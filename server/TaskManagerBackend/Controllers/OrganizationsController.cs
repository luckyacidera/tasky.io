using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskManagerBackend.Data;
using TaskManagerBackend.Helpers;
using TaskManagerBackend.Models.Domain;
using Npgsql;

namespace TaskManagerBackend.Controllers;
[ApiController, Route("api/Organizations"), Authorize]
public class OrganizationsController(TaskDbContext db) : ControllerBase
{
    private string CurrentId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    private static string NewCode() => Convert.ToHexString(RandomNumberGenerator.GetBytes(10));
    public record ApplicationRequest([Required, MinLength(20), MaxLength(1000)] string Reason);
    public record DecisionRequest(bool Approve);
    public record CreateOrganizationRequest([Required, MinLength(2), MaxLength(100)] string Name);
    public record JoinRequest([Required, MaxLength(32)] string Code);

    [HttpGet]
    public async Task<IActionResult> Mine()
    {
        var person = await db.Users.SingleAsync(u => u.Id == CurrentId);
        var isAdmin = User.IsInRole("Admin");
        var organizations = await db.Organizations.Where(o => isAdmin || o.Members.Any(m => m.UserId == CurrentId))
            .OrderBy(o => o.Name).Select(o => new { o.Id, o.Name, o.OwnerId, IsOwner = o.OwnerId == CurrentId,
                IsTabHidden = o.Members.Any(m => m.UserId == CurrentId) ? o.Members.Where(m => m.UserId == CurrentId).Select(m => m.IsTabHidden).First() : db.OrganizationTabPreferences.Any(p => p.OrganizationId == o.Id && p.UserId == CurrentId && p.IsHidden),
                MemberCount = o.Members.Count, TaskCount = db.Tasks.Count(t => t.OrganizationId == o.Id && (isAdmin || t.CreatedById == CurrentId || t.AssignedUsers.Any(a => a.UserId == CurrentId))),
                OpenTaskCount = db.Tasks.Count(t => t.OrganizationId == o.Id && t.Status.Name != "Done" && (isAdmin || t.CreatedById == CurrentId || t.AssignedUsers.Any(a => a.UserId == CurrentId))) }).ToListAsync();
        var application = await db.LeaderApplications.Where(a => a.UserId == CurrentId).OrderByDescending(a => a.Id).Select(a => new { a.Id, a.Status, a.Reason, a.AppliedAt, a.ReviewedAt }).FirstOrDefaultAsync();
        return Ok(ApiResponse.SuccessResponse(new { IsTeamLeader = person.IsTeamLeader || User.IsInRole("Admin"), Application = application, Organizations = organizations }));
    }
    public record TabPreferenceRequest(bool Hidden);
    [HttpPatch("{id:int}/tab")]
    public async Task<IActionResult> SetTabPreference(int id, TabPreferenceRequest request)
    {
        var member = await db.OrganizationMembers.SingleOrDefaultAsync(m => m.OrganizationId == id && m.UserId == CurrentId);
        if (member == null)
        {
            if (!User.IsInRole("Admin") || !await db.Organizations.AnyAsync(o => o.Id == id)) return NotFound(ApiResponse.ErrorResponse("Organization membership not found."));
            var preference = await db.OrganizationTabPreferences.FindAsync(id, CurrentId);
            if (preference == null) { preference = new OrganizationTabPreference { OrganizationId = id, UserId = CurrentId }; db.OrganizationTabPreferences.Add(preference); }
            preference.IsHidden = request.Hidden; await db.SaveChangesAsync();
            return Ok(ApiResponse.SuccessResponse(new { OrganizationId = id, IsTabHidden = request.Hidden }));
        }
        member.IsTabHidden = request.Hidden;
        await db.SaveChangesAsync();
        return Ok(ApiResponse.SuccessResponse(new { member.OrganizationId, member.IsTabHidden }));
    }

    [HttpPost("applications")]
    public async Task<IActionResult> Apply(ApplicationRequest request)
    {
        var person = await db.Users.SingleAsync(u => u.Id == CurrentId);
        if (person.IsTeamLeader || User.IsInRole("Admin")) return BadRequest(ApiResponse.ErrorResponse("You can already create organizations."));
        if (await db.LeaderApplications.AnyAsync(a => a.UserId == CurrentId && a.Status == "Pending")) return Conflict(ApiResponse.ErrorResponse("You already have a pending application."));
        var application = new LeaderApplication { UserId = CurrentId, Reason = request.Reason.Trim() };
        if (application.Reason.Length < 20) return BadRequest(ApiResponse.ErrorResponse("Describe your plans in at least 20 characters."));
        db.LeaderApplications.Add(application);
        try { await db.SaveChangesAsync(); }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: "23505" }) { return Conflict(ApiResponse.ErrorResponse("You already have a pending application.")); }
        return Ok(ApiResponse.SuccessResponse(new { application.Id, application.Status }, "Application submitted."));
    }
    [HttpGet("applications"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Applications() => Ok(ApiResponse.SuccessResponse(await db.LeaderApplications.OrderByDescending(a => a.AppliedAt).Select(a => new { a.Id, a.UserId, Name = a.User.FirstName + " " + a.User.LastName, a.User.Email, a.Reason, a.Status, a.AppliedAt, a.ReviewedAt }).ToListAsync()));

    [HttpPost("applications/{id:int}/decision"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Decide(int id, DecisionRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var application = await db.LeaderApplications.Include(a => a.User).SingleOrDefaultAsync(a => a.Id == id);
        if (application == null) return NotFound(ApiResponse.ErrorResponse("Application not found."));
        if (application.Status != "Pending") return Conflict(ApiResponse.ErrorResponse("This application has already been reviewed."));
        application.Status = request.Approve ? "Approved" : "Rejected";
        application.ReviewedAt = DateTime.UtcNow; application.ReviewedById = CurrentId;
        if (request.Approve) application.User.IsTeamLeader = true;
        await db.SaveChangesAsync(); await transaction.CommitAsync();
        return Ok(ApiResponse.SuccessResponse(new { application.Status }, "Application reviewed."));
    }
    [HttpPost]
    public async Task<IActionResult> Create(CreateOrganizationRequest request)
    {
        if (!User.IsInRole("Admin") && !await db.Users.AnyAsync(u => u.Id == CurrentId && u.IsTeamLeader)) return StatusCode(403, ApiResponse.ErrorResponse("An approved team leader application is required."));
        if (request.Name.Trim().Length < 2) return BadRequest(ApiResponse.ErrorResponse("Enter an organization name of at least two characters."));
        var organization = new Organization { Name = request.Name.Trim(), OwnerId = CurrentId, InviteCode = NewCode() };
        organization.Members.Add(new OrganizationMember { UserId = CurrentId });
        db.Organizations.Add(organization); await db.SaveChangesAsync();
        return Ok(ApiResponse.SuccessResponse(new { organization.Id, organization.Name }, "Organization created."));
    }
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Details(int id)
    {
        var isAdmin = User.IsInRole("Admin");
        var org = await db.Organizations.Include(o => o.Members).ThenInclude(m => m.User).SingleOrDefaultAsync(o => o.Id == id && (isAdmin || o.Members.Any(m => m.UserId == CurrentId)));
        if (org == null) return NotFound(ApiResponse.ErrorResponse("Organization not found."));
        return Ok(ApiResponse.SuccessResponse(new { org.Id, org.Name, org.OwnerId, IsOwner = org.OwnerId == CurrentId, InviteCode = org.OwnerId == CurrentId ? org.InviteCode : null,
            Members = org.Members.Select(m => new { m.UserId, Name = m.User.FirstName + " " + m.User.LastName, m.User.IsActive, m.JoinedAt }) }));
    }
    [HttpPost("{id:int}/refresh-code")]
    public async Task<IActionResult> RefreshCode(int id)
    {
        var org = await db.Organizations.SingleOrDefaultAsync(o => o.Id == id && o.OwnerId == CurrentId);
        if (org == null) return StatusCode(403, ApiResponse.ErrorResponse("Only the organization leader can refresh the invite code."));
        org.InviteCode = NewCode(); await db.SaveChangesAsync();
        return Ok(ApiResponse.SuccessResponse(new { org.InviteCode }, "Invite code refreshed. Existing members remain in the organization."));
    }
    [HttpPost("join")]
    public async Task<IActionResult> Join(JoinRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var code = request.Code.Trim().ToUpperInvariant();
        var org = await db.Organizations.SingleOrDefaultAsync(o => o.InviteCode == code);
        if (org == null) return BadRequest(ApiResponse.ErrorResponse("This invite code is invalid or has been refreshed."));
        if (!await db.OrganizationMembers.AnyAsync(m => m.OrganizationId == org.Id && m.UserId == CurrentId))
        { db.OrganizationMembers.Add(new OrganizationMember { OrganizationId = org.Id, UserId = CurrentId }); await db.SaveChangesAsync(); }
        await transaction.CommitAsync();
        return Ok(ApiResponse.SuccessResponse(new { org.Id, org.Name }, "Organization joined."));
    }
}

using System.ComponentModel.DataAnnotations;
namespace TaskManagerBackend.Models.Domain;
public class LeaderApplication
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public User User { get; set; } = null!;
    [MaxLength(1000)] public string Reason { get; set; } = "";
    [MaxLength(20)] public string Status { get; set; } = "Pending";
    public DateTime AppliedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewedById { get; set; }
}
public class Organization
{
    public int Id { get; set; }
    [MaxLength(100)] public string Name { get; set; } = "";
    public string OwnerId { get; set; } = "";
    public User Owner { get; set; } = null!;
    [MaxLength(32)] public string InviteCode { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<OrganizationMember> Members { get; set; } = new List<OrganizationMember>();
}
public class OrganizationMember
{
    public int OrganizationId { get; set; }
    public Organization Organization { get; set; } = null!;
    public string UserId { get; set; } = "";
    public User User { get; set; } = null!;
    public bool IsTabHidden { get; set; }
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
}

public class OrganizationTabPreference
{
    public int OrganizationId { get; set; }
    public string UserId { get; set; } = "";
    public bool IsHidden { get; set; }
}

using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using TaskManagerBackend.DTOs.SearchFilters;
using TaskManagerBackend.DTOs.User;
using TaskManagerBackend.Helpers;
using TaskManagerBackend.Models.Domain;
using TaskManagerBackend.Services.Interfaces;

[Route("api/[controller]")]
[ApiController]
public class UserController : ControllerBase
{
    private readonly IUserService _userService;
    private readonly ILogger<UserController> _logger;

    public UserController(IUserService userService, ILogger<UserController> logger)
    {
        _userService = userService;
        _logger = logger;
    }


    [HttpPost("Register")]
    public async Task<IActionResult> Register(RegisterRequestDto registerRequestDto)
    {
        var response = await _userService.RegisterAsync(registerRequestDto);
        return response.Success ? Ok(response) : BadRequest(response);
    }

    [HttpPost("Login")]
    public async Task<IActionResult> Login(LoginRequestDto loginRequestDto)
    {
        _logger.LogInformation("Login requested for {Username}. Scheme: {Scheme}. Origin: {Origin}", loginRequestDto.Username, Request.Scheme, Request.Headers.Origin.ToString());
        var response = await _userService.LoginAsync(loginRequestDto);
        if (!response.Success || response.Data is not LoginResponseDto loginData)
            return Unauthorized(response);

        var useSecureCookie = Request.IsHttps;
        var sameSiteMode = SameSiteMode.Lax;

        HttpContext.Response.Cookies.Append("jwt", loginData.JwtToken, new CookieOptions
        {
            HttpOnly = true,
            Secure = useSecureCookie,
            SameSite = sameSiteMode,
            Expires = loginData.TokenExpiration
        });

        _logger.LogInformation("Login cookie issued for {Username}. Secure: {Secure}. SameSite: {SameSite}. Expires: {Expires}", loginRequestDto.Username, useSecureCookie, sameSiteMode, loginData.TokenExpiration);

        return Ok(ApiResponse.SuccessResponse(loginData, "Login successful"));
    }

    [Authorize(Roles ="Admin")]
    [HttpGet("AllUsers")]
    public async Task<IActionResult> GetAllUsers(
    [FromQuery] bool? isActive,
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 5,
    [FromQuery] string? search = null)
    {
        var response = await _userService.GetPaginatedUsersAsync(User, isActive, page, pageSize, search);
        return Ok(ApiResponse.SuccessResponse(response));
    }



    [Authorize]
    [HttpGet("AssignableUsers")]
    public async Task<IActionResult> AssignableUsers(
        [FromQuery] bool? isActive = true,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        [FromQuery] string? search = null)
    {
        var response = await _userService.GetPaginatedUsersAsync(
            User, isActive, Math.Max(page, 1), Math.Clamp(pageSize, 0, 200), search);
        return Ok(ApiResponse.SuccessResponse(response));
    }

    [Authorize]
    [HttpGet("CurrentUser")]
    public async Task<IActionResult> CurrentUser()
    {
        _logger.LogInformation("CurrentUser requested. Authenticated: {Authenticated}. NameIdentifier present: {HasNameIdentifier}",
            User.Identity?.IsAuthenticated ?? false,
            User.Claims.Any(c => c.Type == System.Security.Claims.ClaimTypes.NameIdentifier));
        var response = await _userService.GetCurrentUserAsync(User);
        return response.Success ? Ok(response) : Unauthorized(response);
    }

    [Authorize]
    [HttpPatch("Profile")]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequestDto dto)
    {
        var result = await _userService.UpdateProfileAsync(User, dto);
        return result.Success ? Ok(result) : BadRequest(result);
    }

    [Authorize]
    [HttpPost("ChangePassword")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequestDto dto)
    {
        var result = await _userService.ChangePasswordAsync(User, dto);
        return result.Success ? Ok(result) : BadRequest(result);
    }

    [Authorize]
    [HttpGet("UserStats")]
    public async Task<IActionResult> GetUserStats()
    {
        var response = await _userService.GetUserStatsAsync(User);
        return response.Success ? Ok(response) : Unauthorized(response);
    }


    [HttpPost("Logout")]
    public IActionResult Logout()
    {
        Response.Cookies.Delete("jwt", new CookieOptions
        {
            HttpOnly = true,
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Lax
        });
        return Ok(ApiResponse.SuccessResponse("Logged out successfully."));
    }

    [Authorize(Roles = "Admin")]
    [HttpPatch("ToggleStatus/{userId}")]
    public async Task<IActionResult> ToggleUserStatus(string userId)
    {
        if (User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value == userId)
            return BadRequest(ApiResponse.ErrorResponse("You cannot deactivate your own account."));
        var response = await _userService.ToggleUserStatusAsync(userId);
        return response.Success ? Ok(response) : BadRequest(response);
    }



}

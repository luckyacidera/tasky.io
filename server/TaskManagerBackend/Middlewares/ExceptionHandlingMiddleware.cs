using System.Text.Json;
using TaskManagerBackend.Exceptions;

namespace TaskManagerBackend.Middlewares
{
    public class ExceptionHandlingMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<ExceptionHandlingMiddleware> _logger;

        public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
        {
            _next = next;
            _logger = logger;
        }

        public async Task Invoke(HttpContext context)
        {
            try
            {
                await _next(context);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Request failed at {Path}", context.Request.Path);
                context.Response.ContentType = "application/json";

                var statusCode = ex is Microsoft.EntityFrameworkCore.DbUpdateConcurrencyException ? 409 : ex is AppException appEx
                    ? appEx.StatusCode
                    : StatusCodes.Status500InternalServerError;

                var message = ex is Microsoft.EntityFrameworkCore.DbUpdateConcurrencyException ? "This item changed. Refresh and try again." : ex is AppException ? ex.Message : "An unexpected server error occurred.";
                context.Response.StatusCode = statusCode;
                await context.Response.WriteAsJsonAsync(TaskManagerBackend.Helpers.ApiResponse.ErrorResponse(message));
            }
        }
    }

}

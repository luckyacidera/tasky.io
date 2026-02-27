using Microsoft.AspNetCore.Mvc;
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
                _logger.LogError(ex, "Unhandled exception while processing request {Path}", context.Request.Path);

                var statusCode = ex is AppException appEx
                    ? appEx.StatusCode
                    : StatusCodes.Status500InternalServerError;

                var problemDetails = new ProblemDetails
                {
                    Status = statusCode,
                    Title = statusCode == 500 ? "An unexpected error occurred" : "Request failed",
                    Detail = ex.Message,
                    Instance = context.Request.Path
                };

                context.Response.StatusCode = statusCode;
                await context.Response.WriteAsJsonAsync(problemDetails);
            }
        }
    }
}

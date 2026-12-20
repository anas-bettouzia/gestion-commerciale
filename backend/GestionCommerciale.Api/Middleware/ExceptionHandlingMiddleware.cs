using System.Text.Json;
using GestionCommerciale.Api.Exceptions;
using Microsoft.AspNetCore.Mvc;

namespace GestionCommerciale.Api.Middleware;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception exception)
        {
            await WriteErrorAsync(context, exception);
        }
    }

    private async Task WriteErrorAsync(HttpContext context, Exception exception)
    {
        var (status, title) = exception switch
        {
            NotFoundException => (StatusCodes.Status404NotFound, "Ressource introuvable"),
            BusinessRuleException => (StatusCodes.Status400BadRequest, "Règle de gestion non respectée"),
            ConflictException => (StatusCodes.Status409Conflict, "Conflit"),
            _ => (StatusCodes.Status500InternalServerError, "Erreur interne du serveur")
        };

        if (status == StatusCodes.Status500InternalServerError)
        {
            // Erreur inattendue : on la journalise, mais on ne renvoie pas les détails techniques au client.
            _logger.LogError(exception, "Erreur non gérée");
        }

        var problem = new ProblemDetails
        {
            Status = status,
            Title = title,
            Detail = status == StatusCodes.Status500InternalServerError
                ? "Une erreur inattendue est survenue."
                : exception.Message
        };

        context.Response.StatusCode = status;
        context.Response.ContentType = "application/problem+json";
        await context.Response.WriteAsync(JsonSerializer.Serialize(problem, new JsonSerializerOptions(JsonSerializerDefaults.Web)));
    }
}

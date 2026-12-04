using System.Security.Claims;
using FitTrack.Api.Auth;

namespace FitTrack.Api.Features.Steps;

public static class StepEndpoints
{
    public static IEndpointRouteBuilder MapStepEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/steps").WithTags("Steps");

        group.MapGet("", async (DateOnly? from, DateOnly? to, ClaimsPrincipal user, StepService steps, CancellationToken ct) =>
            Results.Ok(await steps.ListAsync(user.GetUserId(), from, to, ct)));

        group.MapPut("/{date}", async (DateOnly date, StepCountRequest request, ClaimsPrincipal user, StepService steps, CancellationToken ct) =>
            Results.Ok(await steps.UpsertAsync(user.GetUserId(), date, request, ct)));

        group.MapDelete("/{date}", async (DateOnly date, ClaimsPrincipal user, StepService steps, CancellationToken ct) =>
        {
            await steps.DeleteAsync(user.GetUserId(), date, ct);
            return Results.NoContent();
        });

        return app;
    }
}

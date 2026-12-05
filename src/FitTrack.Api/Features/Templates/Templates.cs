using System.Security.Claims;
using System.Text.Json;
using FitTrack.Api.Auth;
using FitTrack.Api.Common;
using FitTrack.Api.Data;
using FitTrack.Api.Domain;
using FitTrack.Api.Features.Workouts;
using Microsoft.EntityFrameworkCore;

namespace FitTrack.Api.Features.Templates;

public sealed record TemplateRequest(string? Name, List<ExerciseRequest>? Exercises);

public sealed record TemplateSetDto(int Reps, decimal WeightKg);

public sealed record TemplateExerciseDto(
    string Name,
    string? ExerciseId,
    ExerciseKind Kind,
    int? DurationSeconds,
    decimal? DistanceKm,
    List<TemplateSetDto> Sets);

public sealed record TemplateDto(Guid Id, string Name, DateTime UpdatedAt, List<TemplateExerciseDto> Exercises);

/// <summary>Saved routines to start workouts from. Private: never shown to friends.</summary>
public sealed class TemplateService(AppDbContext db, TimeProvider time)
{
    public const int MaxTemplates = 100;

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public async Task<List<TemplateDto>> ListAsync(Guid userId, CancellationToken ct)
    {
        var templates = await db.WorkoutTemplates.AsNoTracking()
            .Where(t => t.UserId == userId)
            .OrderByDescending(t => t.UpdatedAt)
            .ToListAsync(ct);
        return templates.Select(ToDto).ToList();
    }

    public async Task<TemplateDto> CreateAsync(Guid userId, TemplateRequest request, CancellationToken ct)
    {
        Validate(request);
        if (await db.WorkoutTemplates.CountAsync(t => t.UserId == userId, ct) >= MaxTemplates)
        {
            throw RequestValidationException.For("name", $"You can save up to {MaxTemplates} templates. Delete some first.");
        }

        var now = time.GetUtcNow().UtcDateTime;
        var template = new WorkoutTemplate { UserId = userId, Name = "", ExercisesJson = "[]", CreatedAt = now };
        Apply(template, request, now);
        db.WorkoutTemplates.Add(template);
        await db.SaveChangesAsync(ct);
        return ToDto(template);
    }

    public async Task<TemplateDto> UpdateAsync(Guid userId, Guid id, TemplateRequest request, CancellationToken ct)
    {
        Validate(request);
        var template = await db.WorkoutTemplates.SingleOrDefaultAsync(t => t.Id == id && t.UserId == userId, ct)
            ?? throw new NotFoundException();
        Apply(template, request, time.GetUtcNow().UtcDateTime);
        await db.SaveChangesAsync(ct);
        return ToDto(template);
    }

    public async Task DeleteAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var deleted = await db.WorkoutTemplates.Where(t => t.Id == id && t.UserId == userId).ExecuteDeleteAsync(ct);
        if (deleted == 0)
        {
            throw new NotFoundException();
        }
    }

    private static void Validate(TemplateRequest request)
    {
        var v = new Validator().Text("name", request.Name, 100);
        var exercises = request.Exercises ?? [];
        if (exercises.Count == 0)
        {
            v.Add("exercises", "Add at least one exercise.");
        }
        else if (exercises.Count > WorkoutValidation.MaxExercises)
        {
            v.Add("exercises", $"At most {WorkoutValidation.MaxExercises} exercises.");
        }

        for (var i = 0; i < exercises.Count && i < WorkoutValidation.MaxExercises; i++)
        {
            WorkoutValidation.ValidateExercise(v, $"exercises[{i}]", exercises[i]);
        }
        v.ThrowIfInvalid();
    }

    private static void Apply(WorkoutTemplate template, TemplateRequest request, DateTime now)
    {
        var exercises = request.Exercises!.Select(x => new TemplateExerciseDto(
            x.Name!.Trim(),
            Validator.Clean(x.ExerciseId),
            x.Kind!.Value,
            x.Kind == ExerciseKind.Cardio ? x.DurationSeconds : null,
            x.Kind == ExerciseKind.Cardio ? x.DistanceKm : null,
            x.Kind == ExerciseKind.Strength
                ? (x.Sets ?? []).Select(s => new TemplateSetDto(s.Reps!.Value, s.WeightKg ?? 0)).ToList()
                : [])).ToList();

        template.Name = request.Name!.Trim();
        template.ExercisesJson = JsonSerializer.Serialize(exercises, Json);
        template.UpdatedAt = now;
    }

    private static TemplateDto ToDto(WorkoutTemplate t) => new(
        t.Id,
        t.Name,
        t.UpdatedAt,
        JsonSerializer.Deserialize<List<TemplateExerciseDto>>(t.ExercisesJson, Json) ?? []);
}

public static class TemplateEndpoints
{
    public static IEndpointRouteBuilder MapTemplateEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/templates").WithTags("Templates");

        group.MapGet("", async (ClaimsPrincipal user, TemplateService templates, CancellationToken ct) =>
            Results.Ok(await templates.ListAsync(user.GetUserId(), ct)));

        group.MapPost("", async (TemplateRequest request, ClaimsPrincipal user, TemplateService templates, CancellationToken ct) =>
        {
            var template = await templates.CreateAsync(user.GetUserId(), request, ct);
            return Results.Created($"/api/templates/{template.Id}", template);
        });

        group.MapPut("/{id:guid}", async (Guid id, TemplateRequest request, ClaimsPrincipal user, TemplateService templates, CancellationToken ct) =>
            Results.Ok(await templates.UpdateAsync(user.GetUserId(), id, request, ct)));

        group.MapDelete("/{id:guid}", async (Guid id, ClaimsPrincipal user, TemplateService templates, CancellationToken ct) =>
        {
            await templates.DeleteAsync(user.GetUserId(), id, ct);
            return Results.NoContent();
        });

        return app;
    }
}

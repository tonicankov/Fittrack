using System.Security.Claims;
using FitTrack.Api.Auth;
using FitTrack.Api.Common;
using FitTrack.Api.Data;
using FitTrack.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace FitTrack.Api.Features.Foods;

public sealed record SavedFoodRequest(string? Name, int? Calories, decimal? ProteinG, decimal? CarbsG, decimal? FatG);

public sealed record SavedFoodDto(Guid Id, string Name, int Calories, decimal? ProteinG, decimal? CarbsG, decimal? FatG, DateTime LastUsedAt)
{
    public static SavedFoodDto From(SavedFood f) => new(f.Id, f.Name, f.Calories, f.ProteinG, f.CarbsG, f.FatG, f.LastUsedAt);
}

/// <summary>A member's own list of foods to log again. Private: never shown to friends.</summary>
public sealed class FoodService(AppDbContext db, TimeProvider time)
{
    public const int MaxFoods = 500;

    public async Task<List<SavedFoodDto>> ListAsync(Guid userId, CancellationToken ct)
    {
        var foods = await db.SavedFoods.AsNoTracking()
            .Where(f => f.UserId == userId)
            .OrderByDescending(f => f.LastUsedAt)
            .ToListAsync(ct);
        return foods.Select(SavedFoodDto.From).ToList();
    }

    /// <summary>Saves a food; saving one with the same name again updates it and moves it to the top.</summary>
    public async Task<SavedFoodDto> SaveAsync(Guid userId, SavedFoodRequest request, CancellationToken ct)
    {
        new Validator()
            .Text("name", request.Name, 100)
            .Range("calories", request.Calories, 0, 10_000)
            .Range("proteinG", request.ProteinG, 0, 1000, required: false)
            .Range("carbsG", request.CarbsG, 0, 1000, required: false)
            .Range("fatG", request.FatG, 0, 1000, required: false)
            .ThrowIfInvalid();

        var name = request.Name!.Trim();
        var now = time.GetUtcNow().UtcDateTime;
        var food = await db.SavedFoods.SingleOrDefaultAsync(f => f.UserId == userId && f.Name == name, ct);
        if (food is null)
        {
            if (await db.SavedFoods.CountAsync(f => f.UserId == userId, ct) >= MaxFoods)
            {
                throw RequestValidationException.For("name", $"You can save up to {MaxFoods} foods. Delete some first.");
            }
            food = new SavedFood { UserId = userId, Name = name, CreatedAt = now };
            db.SavedFoods.Add(food);
        }

        food.Name = name;
        food.Calories = request.Calories!.Value;
        food.ProteinG = request.ProteinG;
        food.CarbsG = request.CarbsG;
        food.FatG = request.FatG;
        food.LastUsedAt = now;
        await db.SaveChangesAsync(ct);
        return SavedFoodDto.From(food);
    }

    public async Task DeleteAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var deleted = await db.SavedFoods.Where(f => f.Id == id && f.UserId == userId).ExecuteDeleteAsync(ct);
        if (deleted == 0)
        {
            throw new NotFoundException();
        }
    }
}

public static class FoodEndpoints
{
    public static IEndpointRouteBuilder MapFoodEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/foods").WithTags("Foods");

        group.MapGet("", async (ClaimsPrincipal user, FoodService foods, CancellationToken ct) =>
            Results.Ok(await foods.ListAsync(user.GetUserId(), ct)));

        group.MapPost("", async (SavedFoodRequest request, ClaimsPrincipal user, FoodService foods, CancellationToken ct) =>
            Results.Ok(await foods.SaveAsync(user.GetUserId(), request, ct)));

        group.MapDelete("/{id:guid}", async (Guid id, ClaimsPrincipal user, FoodService foods, CancellationToken ct) =>
        {
            await foods.DeleteAsync(user.GetUserId(), id, ct);
            return Results.NoContent();
        });

        return app;
    }
}

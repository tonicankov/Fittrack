using FitTrack.Api.Common;
using FitTrack.Api.Data;
using FitTrack.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace FitTrack.Api.Features.Steps;

/// <summary>Daily step counts. They feed the calorie target, so they are never shared.</summary>
public sealed class StepService(AppDbContext db, MemberSettingsProvider members, TimeProvider time)
{
    /// <summary>Records the steps of a day; recording a day again replaces it.</summary>
    public async Task<StepCountDto> UpsertAsync(Guid userId, DateOnly date, StepCountRequest request, CancellationToken ct)
    {
        var today = TimeZones.Today(time, (await members.GetAsync(userId, ct)).TimeZone);
        var v = new Validator().Range("steps", request.Steps, 0, 100_000);
        if (date > today.AddDays(1) || date.Year < 2000)
        {
            v.Add("date", "Must be a date in the past.");
        }
        v.ThrowIfInvalid();

        var entry = await db.StepCounts.SingleOrDefaultAsync(s => s.UserId == userId && s.Date == date, ct);
        if (entry is null)
        {
            entry = new StepCount { UserId = userId, Date = date, CreatedAt = time.GetUtcNow().UtcDateTime };
            db.StepCounts.Add(entry);
        }

        entry.Steps = request.Steps!.Value;
        await db.SaveChangesAsync(ct);
        return StepCountDto.From(entry);
    }

    public async Task DeleteAsync(Guid userId, DateOnly date, CancellationToken ct)
    {
        var deleted = await db.StepCounts.Where(s => s.UserId == userId && s.Date == date).ExecuteDeleteAsync(ct);
        if (deleted == 0)
        {
            throw new NotFoundException();
        }
    }

    /// <summary>Step counts newest first, optionally limited to a date range.</summary>
    public async Task<List<StepCountDto>> ListAsync(Guid userId, DateOnly? from, DateOnly? to, CancellationToken ct)
    {
        var query = db.StepCounts.AsNoTracking().Where(s => s.UserId == userId);
        if (from is not null)
        {
            query = query.Where(s => s.Date >= from);
        }
        if (to is not null)
        {
            query = query.Where(s => s.Date <= to);
        }

        var rows = await query.OrderByDescending(s => s.Date).ToListAsync(ct);
        return rows.Select(StepCountDto.From).ToList();
    }
}

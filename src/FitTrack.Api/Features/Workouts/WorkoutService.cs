using FitTrack.Api.Common;
using FitTrack.Api.Data;
using FitTrack.Api.Domain;
using FitTrack.Api.Features.Feed;
using FitTrack.Api.Features.Friends;
using FitTrack.Api.Features.Goals;
using Microsoft.EntityFrameworkCore;

namespace FitTrack.Api.Features.Workouts;

public sealed class WorkoutService(
    AppDbContext db,
    MemberSettingsProvider members,
    VisibilityService visibility,
    FeedService feed,
    GoalService goals,
    TimeProvider time)
{
    public const int PageSize = 20;

    public async Task<WorkoutDto> CreateAsync(Guid userId, WorkoutRequest request, CancellationToken ct)
    {
        var now = time.GetUtcNow().UtcDateTime;
        WorkoutValidation.Validate(request, now);
        var settings = await members.GetAsync(userId, ct);

        var workout = new Workout { UserId = userId, Name = "", CreatedAt = now };
        Apply(workout, request, request.Visibility ?? settings.DefaultVisibility, now);
        db.Workouts.Add(workout);
        await db.SaveChangesAsync(ct);
        await AfterSaveAsync(workout, settings, ct);

        return WorkoutDto.From(workout);
    }

    public async Task<WorkoutDto> UpdateAsync(Guid userId, Guid id, WorkoutRequest request, CancellationToken ct)
    {
        var now = time.GetUtcNow().UtcDateTime;
        WorkoutValidation.Validate(request, now);

        var workout = await LoadOwnAsync(userId, id, ct);
        // Exercises and sets are replaced as a whole; that is simpler than diffing them
        db.WorkoutExercises.RemoveRange(workout.Exercises);
        Apply(workout, request, request.Visibility ?? workout.Visibility, now);
        // The new rows already have their Guid keys, so add them explicitly;
        // otherwise EF would take them for existing rows and try to update them.
        db.WorkoutExercises.AddRange(workout.Exercises);
        await db.SaveChangesAsync(ct);
        await AfterSaveAsync(workout, await members.GetAsync(userId, ct), ct);

        return WorkoutDto.From(workout);
    }

    public async Task DeleteAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var workout = await LoadOwnAsync(userId, id, ct);
        await feed.RemoveForWorkoutAsync(workout.Id, ct);
        db.Workouts.Remove(workout);
        await db.SaveChangesAsync(ct);
    }

    public async Task<WorkoutDto> GetAsync(Guid viewerId, Guid id, CancellationToken ct)
    {
        var workout = await WithExercises(visibility.VisibleTo(db.Workouts.AsNoTracking(), viewerId))
            .SingleOrDefaultAsync(w => w.Id == id, ct)
            ?? throw new NotFoundException();
        return WorkoutDto.From(workout);
    }

    public async Task<Page<WorkoutDto>> ListAsync(Guid viewerId, Guid ownerId, DateTime? before, CancellationToken ct)
    {
        var query = WithExercises(visibility.VisibleTo(db.Workouts.AsNoTracking(), viewerId))
            .Where(w => w.UserId == ownerId);
        if (before is not null)
        {
            query = query.Where(w => w.PerformedAt < before);
        }

        var rows = await query.OrderByDescending(w => w.PerformedAt).Take(PageSize + 1).ToListAsync(ct);
        return Page<WorkoutDto>.From(rows, PageSize, w => w.PerformedAt, WorkoutDto.From);
    }

    /// <summary>How many workouts the member has logged; the app numbers new workouts with it.</summary>
    public async Task<WorkoutCount> CountAsync(Guid userId, CancellationToken ct) =>
        new(await db.Workouts.CountAsync(w => w.UserId == userId, ct));

    /// <summary>The member's own workouts from <paramref name="from"/> to <paramref name="to"/> (inclusive, local dates).</summary>
    public async Task<List<WorkoutDaySummary>> SummarizeAsync(Guid userId, DateOnly from, DateOnly to, CancellationToken ct)
    {
        if (to < from || to.DayNumber - from.DayNumber > 400)
        {
            throw RequestValidationException.For("to", "Pick a range of at most 400 days.");
        }

        var tz = (await members.GetAsync(userId, ct)).TimeZone;
        var start = TimeZones.StartOfDayUtc(from, tz);
        var end = TimeZones.StartOfDayUtc(to.AddDays(1), tz);

        var rows = await db.Workouts.AsNoTracking()
            .Include(w => w.Exercises)
            .Where(w => w.UserId == userId && w.PerformedAt >= start && w.PerformedAt < end)
            .OrderBy(w => w.PerformedAt)
            .ToListAsync(ct);

        return rows
            .Select(w => new WorkoutDaySummary(
                w.Id,
                TimeZones.LocalDate(w.PerformedAt, tz),
                w.DurationSeconds,
                Math.Min(w.Exercises.Where(x => x.Kind == ExerciseKind.Cardio).Sum(x => x.DurationSeconds ?? 0), w.DurationSeconds)))
            .ToList();
    }

    /// <summary>Names of exercises the member logged before, so the same exercise is always spelled the same way.</summary>
    public async Task<List<string>> SuggestExerciseNamesAsync(Guid userId, string? prefix, CancellationToken ct)
    {
        // Lower-case both sides so the match does not depend on the column collation
        var start = (Validator.Clean(prefix) ?? "").ToLowerInvariant();

        return await (
                from x in db.WorkoutExercises
                join w in db.Workouts on x.WorkoutId equals w.Id
                where w.UserId == userId && x.Name.ToLower().StartsWith(start)
                select x.Name)
            .Distinct()
            .OrderBy(name => name)
            .Take(10)
            .ToListAsync(ct);
    }

    /// <summary>Keeps the feed post and goal progress in step with a saved workout.</summary>
    private async Task AfterSaveAsync(Workout workout, MemberSettings settings, CancellationToken ct)
    {
        await feed.SyncWorkoutPostAsync(workout, ct);
        await goals.EvaluateAsync(workout.UserId, TimeZones.LocalDate(workout.PerformedAt, settings.TimeZone), ct);
    }

    private async Task<Workout> LoadOwnAsync(Guid userId, Guid id, CancellationToken ct) =>
        await WithExercises(db.Workouts).SingleOrDefaultAsync(w => w.Id == id && w.UserId == userId, ct)
        ?? throw new NotFoundException();

    private static IQueryable<Workout> WithExercises(IQueryable<Workout> query) =>
        query.Include(w => w.Exercises).ThenInclude(x => x.Sets);

    private static void Apply(Workout workout, WorkoutRequest request, Visibility visibility, DateTime now)
    {
        workout.Name = request.Name!.Trim();
        workout.PerformedAt = request.PerformedAt?.UtcDateTime ?? now;
        workout.DurationSeconds = request.DurationSeconds!.Value;
        workout.Notes = Validator.Clean(request.Notes);
        workout.Visibility = visibility;
        workout.Exercises = request.Exercises!.Select((x, i) => new WorkoutExercise
        {
            Position = i,
            Name = x.Name!.Trim(),
            ExerciseId = Validator.Clean(x.ExerciseId),
            Kind = x.Kind!.Value,
            DurationSeconds = x.Kind == ExerciseKind.Cardio ? x.DurationSeconds : null,
            DistanceKm = x.Kind == ExerciseKind.Cardio ? x.DistanceKm : null,
            Sets = x.Kind == ExerciseKind.Strength
                ? (x.Sets ?? []).Select((s, j) => new ExerciseSet
                {
                    Position = j,
                    Reps = s.Reps!.Value,
                    WeightKg = s.WeightKg ?? 0,
                }).ToList()
                : [],
        }).ToList();
    }
}

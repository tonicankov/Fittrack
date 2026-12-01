using Microsoft.EntityFrameworkCore;

namespace FitTrack.Api.Data;

public static class DatabaseInitializer
{
    /// <summary>
    /// Waits for MySQL to accept connections (in Docker it can take a few seconds after
    /// the container starts), then applies any migrations the database does not have yet.
    /// </summary>
    public static async Task InitializeAsync(IServiceProvider services, ILogger logger, CancellationToken ct = default)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        await WaitForDatabaseAsync(db, logger, ct);

        var applied = await db.Database.GetAppliedMigrationsAsync(ct);
        if (!applied.Any() && await TableExistsAsync(db, "Users", ct))
        {
            throw new InvalidOperationException(
                "This database was created before FitTrack used migrations, so it cannot be upgraded. " +
                "Reset it once with 'docker compose down -v' (this deletes its data) and start again.");
        }

        var pending = (await db.Database.GetPendingMigrationsAsync(ct)).ToList();
        if (pending.Count == 0)
        {
            logger.LogInformation("Database schema is up to date.");
            return;
        }

        logger.LogInformation("Applying migrations: {Migrations}", string.Join(", ", pending));
        await db.Database.MigrateAsync(ct);
    }

    private static async Task WaitForDatabaseAsync(AppDbContext db, ILogger logger, CancellationToken ct)
    {
        const int maxAttempts = 10;

        for (var attempt = 1; ; attempt++)
        {
            try
            {
                await db.Database.OpenConnectionAsync(ct);
                await db.Database.CloseConnectionAsync();
                return;
            }
            catch (Exception ex) when (attempt < maxAttempts && !ct.IsCancellationRequested)
            {
                logger.LogWarning("Database not reachable yet (attempt {Attempt}/{Max}): {Message}", attempt, maxAttempts, ex.Message);
                await Task.Delay(TimeSpan.FromSeconds(3), ct);
            }
        }
    }

    private static async Task<bool> TableExistsAsync(AppDbContext db, string table, CancellationToken ct) =>
        await db.Database
            .SqlQuery<long>($"SELECT COUNT(*) AS Value FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = {table}")
            .SingleAsync(ct) > 0;
}

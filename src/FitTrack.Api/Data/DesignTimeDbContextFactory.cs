using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace FitTrack.Api.Data;

/// <summary>
/// Used only by the <c>dotnet ef</c> tools to create migrations. Adding a migration
/// does not connect to the database, so the local development connection string is enough.
/// </summary>
public sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args) =>
        new(new DbContextOptionsBuilder<AppDbContext>()
            .UseMySQL("Server=localhost;Port=3306;Database=fittrack;Uid=fittrack;Pwd=fittrack_dev_password")
            .Options);
}

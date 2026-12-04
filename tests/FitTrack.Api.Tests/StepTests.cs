using System.Net;
using System.Net.Http.Json;
using FitTrack.Api.Features.Steps;

namespace FitTrack.Api.Tests;

[Collection(ApiCollection.Name)]
public class StepTests(ApiFactory factory)
{
    [Fact]
    public async Task Recording_a_day_twice_replaces_the_steps()
    {
        var member = await factory.RegisterAsync();

        await member.Client.PutAsync<StepCountDto>("/api/steps/2026-11-02", new { steps = 4000 });
        await member.Client.PutAsync<StepCountDto>("/api/steps/2026-11-02", new { steps = 9500 });
        await member.Client.PutAsync<StepCountDto>("/api/steps/2026-11-03", new { steps = 12000 });

        var all = await member.Client.GetAsync<List<StepCountDto>>("/api/steps?from=2026-11-01&to=2026-11-30");

        Assert.Equal(new[] { 12000, 9500 }, all.Select(s => s.Steps).ToArray());
    }

    [Fact]
    public async Task Steps_are_validated_and_can_be_deleted()
    {
        var member = await factory.RegisterAsync();

        var invalid = await member.Client.PutAsJsonAsync("/api/steps/2026-11-02", new { steps = -5 });
        await member.Client.PutAsync<StepCountDto>("/api/steps/2026-11-02", new { steps = 5000 });
        var delete = await member.Client.DeleteAsync("/api/steps/2026-11-02");
        var stranger = await factory.RegisterAsync();
        var othersSteps = await stranger.Client.GetAsync<List<StepCountDto>>("/api/steps");

        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);
        Assert.Empty(othersSteps);
        Assert.Empty(await member.Client.GetAsync<List<StepCountDto>>("/api/steps"));
    }
}

using FitTrack.Api.Domain;

namespace FitTrack.Api.Features.Steps;

public sealed record StepCountRequest(int? Steps);

public sealed record StepCountDto(DateOnly Date, int Steps)
{
    public static StepCountDto From(StepCount s) => new(s.Date, s.Steps);
}

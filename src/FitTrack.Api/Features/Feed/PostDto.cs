using FitTrack.Api.Common;
using FitTrack.Api.Domain;

namespace FitTrack.Api.Features.Feed;

public sealed record PostDto(
    Guid Id,
    Guid AuthorId,
    string AuthorName,
    PostType Type,
    string Summary,
    Guid? WorkoutId,
    Guid? GoalId,
    DateTime CreatedAt,
    string? AuthorAvatarUrl)
{
    public static PostDto From(ActivityPost p, string authorName, DateTime? authorAvatarUpdatedAt) =>
        new(p.Id, p.UserId, authorName, p.Type, p.Summary, p.WorkoutId, p.GoalId, p.CreatedAt,
            AvatarUrls.For(p.UserId, authorAvatarUpdatedAt));
}

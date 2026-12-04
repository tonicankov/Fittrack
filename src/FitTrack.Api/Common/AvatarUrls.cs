namespace FitTrack.Api.Common;

public static class AvatarUrls
{
    /// <summary>The picture's address, with a version so a new upload is not served from cache. Null without a picture.</summary>
    public static string? For(Guid userId, DateTime? updatedAt) =>
        updatedAt is { } at ? $"/api/users/{userId}/avatar?v={at.Ticks}" : null;
}

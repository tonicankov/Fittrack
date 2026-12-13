using FitTrack.Api.Common;
using FitTrack.Api.Domain;

namespace FitTrack.Api.Features.Accounts;

public sealed record RegisterRequest(string? InviteCode, string? Email, string? DisplayName, string? Password, string? TimeZone);

public sealed record LoginRequest(string? Email, string? Password);

public sealed record AuthResponse(string AccessToken, DateTime ExpiresAt, MeDto User);

public sealed record MeDto(
    Guid Id,
    string Email,
    string DisplayName,
    string TimeZone,
    Visibility DefaultVisibility,
    DateTime CreatedAt,
    Sex? Sex,
    int? BirthYear,
    decimal? HeightCm,
    ActivityLevel? ActivityLevel,
    DietStyle? DietStyle,
    string? AvatarUrl)
{
    public static MeDto From(User user) => new(
        user.Id, user.Email, user.DisplayName, user.TimeZone, user.DefaultVisibility, user.CreatedAt,
        user.Sex, user.BirthYear, user.HeightCm, user.ActivityLevel, user.DietStyle, AvatarUrls.For(user.Id, user.AvatarUpdatedAt));
}

/// <summary>
/// Time zone, default visibility and diet style are kept when left out. The body data
/// (sex, birth year, height, activity level) is replaced as sent, so null clears it.
/// </summary>
public sealed record UpdateProfileRequest(
    string? DisplayName,
    string? TimeZone,
    Visibility? DefaultVisibility,
    Sex? Sex,
    int? BirthYear,
    decimal? HeightCm,
    ActivityLevel? ActivityLevel,
    DietStyle? DietStyle = null);

namespace FitTrack.Api.Domain;

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();

    /// <summary>Stored in lower case so lookups are case-insensitive.</summary>
    public required string Email { get; set; }

    public required string DisplayName { get; set; }

    public string PasswordHash { get; set; } = "";

    /// <summary>IANA time zone, e.g. Europe/Amsterdam. Used to decide what "a day" means for this member.</summary>
    public string TimeZone { get; set; } = "Europe/Amsterdam";

    public Visibility DefaultVisibility { get; set; } = Visibility.Friends;

    public DateTime CreatedAt { get; set; }

    // Body data for the calorie and protein targets. All optional until the member fills them in.

    public Sex? Sex { get; set; }

    public int? BirthYear { get; set; }

    public decimal? HeightCm { get; set; }

    public ActivityLevel? ActivityLevel { get; set; }

    /// <summary>Balanced when not chosen.</summary>
    public DietStyle? DietStyle { get; set; }

    /// <summary>When the profile picture last changed; null without one. Used to bust caches.</summary>
    public DateTime? AvatarUpdatedAt { get; set; }
}

/// <summary>The profile picture, kept out of <see cref="User"/> so loading a user never loads the image.</summary>
public class UserAvatar
{
    public Guid UserId { get; set; }

    public byte[] Data { get; set; } = [];

    public required string ContentType { get; set; }
}

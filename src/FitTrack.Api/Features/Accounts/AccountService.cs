using FitTrack.Api.Auth;
using FitTrack.Api.Common;
using FitTrack.Api.Data;
using FitTrack.Api.Domain;
using FitTrack.Api.Features.Invites;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace FitTrack.Api.Features.Accounts;

public sealed class AccountService(
    AppDbContext db,
    InviteService invites,
    TokenService tokens,
    IPasswordHasher<User> hasher,
    TimeProvider time)
{
    public const int MinPasswordLength = 8;
    private const string InvalidInvite = "This invite code is not valid.";

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        var email = NormalizeEmail(request.Email);
        var timeZone = Validator.Clean(request.TimeZone) ?? TimeZones.Default;

        var validator = new Validator()
            .Text("displayName", request.DisplayName, 50)
            .Text("email", email, 256);
        if (email is not null && !LooksLikeEmail(email))
        {
            validator.Add("email", "Not a valid e-mail address.");
        }
        ValidatePassword(validator, request.Password);
        if (!TimeZones.IsValid(timeZone))
        {
            validator.Add("timeZone", "Unknown time zone.");
        }
        validator.ThrowIfInvalid();

        var invite = await invites.FindRedeemableAsync(request.InviteCode, ct)
            ?? throw RequestValidationException.For("inviteCode", InvalidInvite);

        if (await db.Users.AnyAsync(u => u.Email == email, ct))
        {
            throw RequestValidationException.For("email", "This e-mail address is already registered.");
        }

        var now = time.GetUtcNow().UtcDateTime;
        var user = new User
        {
            Email = email!,
            DisplayName = request.DisplayName!.Trim(),
            TimeZone = timeZone,
            DefaultVisibility = Visibility.Friends,
            CreatedAt = now,
        };
        user.PasswordHash = hasher.HashPassword(user, request.Password!);
        db.Users.Add(user);

        invite.UsedById = user.Id;
        invite.UsedAt = now;

        // An invite links two people who know each other, so they start out as friends.
        // The bootstrap invite has no inviter.
        if (invite.CreatedById is { } inviterId)
        {
            db.Friendships.Add(new Friendship
            {
                RequesterId = inviterId,
                AddresseeId = user.Id,
                Status = FriendshipStatus.Accepted,
                CreatedAt = now,
                RespondedAt = now,
            });
        }

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            // Someone else redeemed the same code a moment earlier
            throw RequestValidationException.For("inviteCode", InvalidInvite);
        }

        return CreateResponse(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var email = NormalizeEmail(request.Email);
        var user = email is null ? null : await db.Users.SingleOrDefaultAsync(u => u.Email == email, ct);
        if (user is null || string.IsNullOrEmpty(request.Password))
        {
            throw new AuthenticationFailedException();
        }

        var result = hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (result == PasswordVerificationResult.Failed)
        {
            throw new AuthenticationFailedException();
        }

        if (result == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = hasher.HashPassword(user, request.Password);
            await db.SaveChangesAsync(ct);
        }

        return CreateResponse(user);
    }

    public async Task<MeDto> GetMeAsync(Guid userId, CancellationToken ct) =>
        MeDto.From(await FindUserAsync(userId, ct));

    public async Task<MeDto> UpdateProfileAsync(Guid userId, UpdateProfileRequest request, CancellationToken ct)
    {
        var timeZone = Validator.Clean(request.TimeZone);
        var thisYear = time.GetUtcNow().Year;
        var validator = new Validator()
            .Text("displayName", request.DisplayName, 50)
            .Range("birthYear", request.BirthYear, 1900, thisYear - 10, required: false)
            .Range("heightCm", request.HeightCm, 100, 250, required: false);
        if (timeZone is not null && !TimeZones.IsValid(timeZone))
        {
            validator.Add("timeZone", "Unknown time zone.");
        }
        validator.ThrowIfInvalid();

        var user = await FindUserAsync(userId, ct);
        user.DisplayName = request.DisplayName!.Trim();
        user.TimeZone = timeZone ?? user.TimeZone;
        user.DefaultVisibility = request.DefaultVisibility ?? user.DefaultVisibility;
        user.Sex = request.Sex;
        user.BirthYear = request.BirthYear;
        user.HeightCm = request.HeightCm;
        user.ActivityLevel = request.ActivityLevel;
        user.DietStyle = request.DietStyle ?? user.DietStyle;
        await db.SaveChangesAsync(ct);
        return MeDto.From(user);
    }

    public const int MaxAvatarBytes = 512 * 1024;
    private static readonly string[] AvatarTypes = ["image/jpeg", "image/png", "image/webp"];

    /// <summary>Stores a profile picture. The app scales it down before uploading, so it stays small.</summary>
    public async Task<MeDto> SetAvatarAsync(Guid userId, string? contentType, byte[] data, CancellationToken ct)
    {
        var type = contentType?.Split(';')[0].Trim().ToLowerInvariant();
        if (type is null || !AvatarTypes.Contains(type))
        {
            throw RequestValidationException.For("avatar", "Upload a JPEG, PNG or WebP image.");
        }
        if (data.Length == 0 || data.Length > MaxAvatarBytes)
        {
            throw RequestValidationException.For("avatar", "The picture must be smaller than 512 KB.");
        }

        var user = await FindUserAsync(userId, ct);
        var avatar = await db.UserAvatars.SingleOrDefaultAsync(a => a.UserId == userId, ct);
        if (avatar is null)
        {
            avatar = new UserAvatar { UserId = userId, ContentType = type };
            db.UserAvatars.Add(avatar);
        }

        avatar.ContentType = type;
        avatar.Data = data;
        user.AvatarUpdatedAt = time.GetUtcNow().UtcDateTime;
        await db.SaveChangesAsync(ct);
        return MeDto.From(user);
    }

    public async Task<MeDto> RemoveAvatarAsync(Guid userId, CancellationToken ct)
    {
        var user = await FindUserAsync(userId, ct);
        await db.UserAvatars.Where(a => a.UserId == userId).ExecuteDeleteAsync(ct);
        user.AvatarUpdatedAt = null;
        await db.SaveChangesAsync(ct);
        return MeDto.From(user);
    }

    public async Task<UserAvatar?> FindAvatarAsync(Guid userId, CancellationToken ct) =>
        await db.UserAvatars.AsNoTracking().SingleOrDefaultAsync(a => a.UserId == userId, ct);

    /// <summary>
    /// Deletes the account. Every table that refers to the user cascades in the database,
    /// so this removes all of the member's data (GDPR right to erasure).
    /// </summary>
    public async Task DeleteAccountAsync(Guid userId, CancellationToken ct)
    {
        var user = await FindUserAsync(userId, ct);
        db.Users.Remove(user);
        await db.SaveChangesAsync(ct);
    }

    private async Task<User> FindUserAsync(Guid userId, CancellationToken ct) =>
        await db.Users.SingleOrDefaultAsync(u => u.Id == userId, ct) ?? throw new NotFoundException();

    private AuthResponse CreateResponse(User user)
    {
        var token = tokens.CreateToken(user);
        return new AuthResponse(token.Token, token.ExpiresAt, MeDto.From(user));
    }

    private static void ValidatePassword(Validator validator, string? password)
    {
        if (string.IsNullOrEmpty(password) || password.Length < MinPasswordLength)
        {
            validator.Add("password", $"Must be at least {MinPasswordLength} characters.");
        }
        else if (password.Length > 128)
        {
            validator.Add("password", "Must be at most 128 characters.");
        }
    }

    private static string? NormalizeEmail(string? email) => Validator.Clean(email)?.ToLowerInvariant();

    private static bool LooksLikeEmail(string email)
    {
        var at = email.IndexOf('@');
        return at > 0 && at == email.LastIndexOf('@') && at < email.Length - 1 && !email.Any(char.IsWhiteSpace);
    }
}

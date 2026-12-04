using System.Security.Claims;
using System.Text.Json;
using FitTrack.Api.Auth;
using Microsoft.Extensions.Options;

namespace FitTrack.Api.Features.Accounts;

public static class AccountEndpoints
{
    public static IEndpointRouteBuilder MapAccountEndpoints(this IEndpointRouteBuilder app)
    {
        var auth = app.MapGroup("/api/auth").WithTags("Auth").AllowAnonymous();

        auth.MapPost("/register", async (RegisterRequest request, AccountService accounts, CancellationToken ct) =>
            Results.Ok(await accounts.RegisterAsync(request, ct)));

        auth.MapPost("/login", async (LoginRequest request, AccountService accounts, CancellationToken ct) =>
            Results.Ok(await accounts.LoginAsync(request, ct)));

        var me = app.MapGroup("/api/me").WithTags("Account");

        me.MapGet("", async (ClaimsPrincipal user, AccountService accounts, CancellationToken ct) =>
            Results.Ok(await accounts.GetMeAsync(user.GetUserId(), ct)));

        me.MapPut("", async (UpdateProfileRequest request, ClaimsPrincipal user, AccountService accounts, CancellationToken ct) =>
            Results.Ok(await accounts.UpdateProfileAsync(user.GetUserId(), request, ct)));

        me.MapPut("/avatar", async (HttpRequest http, ClaimsPrincipal user, AccountService accounts, CancellationToken ct) =>
        {
            // Either the raw image as the body (the website), or a multipart form with one file (the phone app)
            var contentType = http.ContentType;
            var body = http.Body;
            if (http.HasFormContentType)
            {
                var form = await http.ReadFormAsync(ct);
                var file = form.Files.FirstOrDefault();
                if (file is null)
                {
                    return Results.Ok(await accounts.SetAvatarAsync(user.GetUserId(), null, [], ct));
                }
                contentType = file.ContentType;
                body = file.OpenReadStream();
            }

            // Read at most one byte past the limit, so an oversized upload is refused without buffering all of it.
            using var buffer = new MemoryStream();
            var chunk = new byte[16 * 1024];
            int read;
            while (buffer.Length <= AccountService.MaxAvatarBytes && (read = await body.ReadAsync(chunk, ct)) > 0)
            {
                buffer.Write(chunk, 0, read);
            }
            return Results.Ok(await accounts.SetAvatarAsync(user.GetUserId(), contentType, buffer.ToArray(), ct));
        });

        me.MapDelete("/avatar", async (ClaimsPrincipal user, AccountService accounts, CancellationToken ct) =>
            Results.Ok(await accounts.RemoveAvatarAsync(user.GetUserId(), ct)));

        // Anonymous, so it works in an <img> tag without a token. The id is a random Guid.
        app.MapGet("/api/users/{id:guid}/avatar", async (Guid id, HttpContext http, AccountService accounts, CancellationToken ct) =>
            {
                var avatar = await accounts.FindAvatarAsync(id, ct);
                if (avatar is null)
                {
                    return Results.NotFound();
                }

                // Every upload gets a new ?v= in its URL, so a versioned URL never changes
                http.Response.Headers.CacheControl = http.Request.Query.ContainsKey("v")
                    ? "public, max-age=31536000, immutable"
                    : "no-cache";
                return Results.File(avatar.Data, avatar.ContentType);
            })
            .AllowAnonymous()
            .WithTags("Account");

        me.MapGet("/export", async (
            ClaimsPrincipal user,
            ExportService export,
            IOptions<Microsoft.AspNetCore.Http.Json.JsonOptions> json,
            TimeProvider time,
            CancellationToken ct) =>
        {
            var data = await export.ExportAsync(user.GetUserId(), ct);
            var options = new JsonSerializerOptions(json.Value.SerializerOptions) { WriteIndented = true };
            var fileName = $"fittrack-export-{time.GetUtcNow():yyyy-MM-dd}.json";
            return Results.File(JsonSerializer.SerializeToUtf8Bytes(data, options), "application/json", fileName);
        });

        me.MapDelete("", async (ClaimsPrincipal user, AccountService accounts, CancellationToken ct) =>
        {
            await accounts.DeleteAccountAsync(user.GetUserId(), ct);
            return Results.NoContent();
        });

        return app;
    }
}

# FitTrack

A small social fitness tracker for a group of friends. Log workouts set by set, food with calories and macros, and body weight and steps; set a target weight and get daily calorie and protein targets from it; follow what your friends share in a live feed; and see your progress on a dashboard.

**Stack:** C# · ASP.NET Core 10 (minimal APIs) · Entity Framework Core 10 · MySQL 8.4 · SignalR · React 18 + TypeScript (Vite) · Recharts · React Native (Expo) for Android · Docker · xUnit + Testcontainers · GitHub Actions

## Features

- **Invite-only accounts.** Members create invite links; whoever joins with one becomes their friend automatically. JWT authentication, passwords hashed with PBKDF2.
- **Workouts** like a gym logbook: a stopwatch runs from the moment you start (or type the time in), you add exercises from a library of about 750, enter kg and reps per set and tick each set off as you finish it.
- **Exercise library** from the public-domain [free-exercise-db](https://github.com/yuhonas/free-exercise-db), sorted into strength, calisthenics and cardio. Each exercise shows its start and end photos in turn as the movement, the muscles it trains on a body diagram, and step-by-step instructions.
- **Food** with calories and optional protein, carbs and fat, per day.
- **Body**: weight and body fat, and daily steps.
- **One goal: a target weight.** From sex, age, height, how active your normal day is, your logged steps and your last 7 days of workouts, the app works out what you burn and sets a daily calorie target (a deficit to lose, a surplus to gain) and a protein target. See `web/src/lib/nutrition.ts`.
- **Calendars** in the feed: the days you trained, and the days your diet was on track (at least 85% of the protein target, and calories within −10%/+20% of target when gaining, −20%/+10% when losing).
- **Live feed.** Workouts appear in your friends' feeds the moment they are saved, over SignalR, and open to show every set.
- **Profile pictures**, cropped and scaled in the browser before upload.
- **Progress dashboard**: today's targets against what you ate, weight trend against your target, workouts per week and weight lifted per week.
- **Light and dark** themes that follow the phone.

## Run it

You need [Docker](https://www.docker.com/). From the repository root:

```bash
docker compose up --build
```

Open <http://localhost:8080>. Without a `.env` file this uses development passwords and a public JWT key, which is fine on your own computer only.

FitTrack is invite-only, so the very first account needs an invite that nobody issued. While no account exists, the API writes one to its log:

```bash
docker compose logs api | grep "invite code"
```

Register with that code, then invite everyone else from the Friends page.

## Host it

On a server, FitTrack runs with `docker-compose.prod.yml` layered on top. It refuses to start without your own secrets, serves the app over HTTPS through Caddy (certificates from Let's Encrypt, renewed automatically), keeps MySQL and the web container off the internet and adds a backup service. Point a domain at the server first and put it in `DOMAIN`.

```bash
cp .env.example .env    # fill in every value (openssl rand -hex 32) and uncomment COMPOSE_FILE
docker compose up -d --build
```

To deploy a new version: `git pull && docker compose up -d --build`. The API applies any new database migrations when it starts.

**Backups.** The `backup` service dumps the database into `backups/` on the server once a day and keeps the newest 14. For a backup right now, and to restore one:

```bash
docker compose exec backup bash /backup.sh once
docker compose exec -T db sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD"' < backups/fittrack-YYYYMMDD-HHMMSS.sql
```

The dumps live on the same server, so copy one somewhere else now and then.

## Develop

Requirements: [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0), [Node.js 22](https://nodejs.org/) and Docker.

```bash
# Database in Docker
docker compose up -d db

# API on http://localhost:5080 (applies database migrations on start)
dotnet run --project src/FitTrack.Api

# Web client on http://localhost:5173 (proxies /api and /hubs to the API)
cd web
npm install
npm run dev
```

**Changing the data model.** After editing an entity or `AppDbContext`, add a migration and commit it with the change. The API applies it on its next start, locally and on the server, without losing data:

```bash
dotnet tool restore
dotnet ef migrations add AddMealNotes --project src/FitTrack.Api --output-dir Data/Migrations
```

In development the OpenAPI document is served at <http://localhost:5080/openapi/v1.json>, and `src/FitTrack.Api/FitTrack.Api.http` has requests you can send from VS Code (REST Client) or Rider.

## Android app

`mobile/` is the Android app, built with React Native and Expo. It has the same screens as the website and talks to the server at `https://fittrackt.duckdns.org` (set `EXPO_PUBLIC_API_URL` to build it for another server). The API types, the calorie math, the exercise library and the formatting helpers are the web client's own files in `web/src`, so both apps always agree.

**Installing it.** Every push to `main` that touches the app builds a new APK and publishes it as a GitHub release. On the phone, open <https://github.com/tonicankov/Fittrack/releases/latest/download/fittrack.apk>, allow the browser to install apps when Android asks, and install. An update installs the same way, over the old version.

**Signing.** Updates only install over the old version when both are signed with the same key. The workflow reads it from two repository secrets: `ANDROID_KEYSTORE_BASE64` (the keystore file, base64-encoded) and `ANDROID_KEYSTORE_PASSWORD`. Keep a copy of the keystore somewhere safe: without it, the next build can only be installed after uninstalling the app.

**Developing.** With an Android phone on USB or an emulator and the [Android SDK](https://developer.android.com/studio) installed:

```bash
cd mobile
npm install
npx expo run:android
```

## Tests

```bash
dotnet test           # unit + integration tests; integration tests start MySQL with Testcontainers, so Docker must run
cd web && npm test    # client unit tests
```

GitHub Actions runs both on every push, type-checks and builds the client, and starts the whole Docker stack for a smoke test through nginx.

## Project layout

```
src/FitTrack.Api/
  Domain/        entities and enums
  Data/          AppDbContext: keys, indexes, conversions, cascade deletes
  Auth/          JWT options and token creation
  Common/        problem-details errors, validation, time zones, paging
  Features/      one folder per area: endpoints, service, request/response models
    Accounts/ Invites/ Friends/ Workouts/ Meals/ Measurements/ Steps/ Goals/ Feed/ Stats/
tests/FitTrack.Api.Tests/
  ApiFactory.cs  boots the API against a throwaway MySQL container
mobile/
  src/app/       screens (Expo Router: one file per screen)
  src/components/  building blocks, the workout editor, charts, calendar
  plugins/       release signing for the APK
web/
  src/api/       typed fetch client and DTO types
  src/pages/     feed, logging, progress, friends, settings
  src/lib/       calorie targets (nutrition.ts), exercise library, formatting
  public/exercises.json  the exercise library, built by scripts/build-exercises.py
  nginx.conf     serves the build and proxies /api and /hubs in Docker
```

## Design notes

- **Visibility is one rule in one place.** `VisibilityService.VisibleTo` filters any query of owned entries to "mine, or shared by a friend". The friendship check is an `EXISTS` subquery, so it stays in SQL.
- **Friendships are stored once**, in the direction they were requested; "are A and B friends" looks both ways.
- **Feed posts are stored**, pointing at the workout or goal they are about. A post is removed (and removed live from friends' screens) when its entry is deleted or made private.
- **Times are UTC, days are local.** Timestamps are stored in UTC; "today" and "this week" are evaluated in each member's own time zone, so a late-night snack counts for the right day.
- **Friends see goal progress, not the numbers behind it.** Progress can come from private entries, so for someone else's goal the API returns the percentage but hides current and starting values.
- **The dashboard is computed on demand** from the member's own entries and is never shown to anyone else.

## Updating the exercise library

```bash
git clone --depth 1 https://github.com/yuhonas/free-exercise-db.git /tmp/free-exercise-db
python3 web/scripts/build-exercises.py /tmp/free-exercise-db/dist/exercises.json web/public/exercises.json
```

The photos are loaded straight from that repository on GitHub, so they are not part of this one.

## Not in this version

Habits and streaks, kudos and comments, food database lookup, workout templates, password reset by e-mail, and refresh tokens.

# FitTrack

A training, food and body-weight tracker for a small group of friends, with a website and an Android app. I built it for my girlfriend and me, and it runs at [fittrackt.duckdns.org](https://fittrackt.duckdns.org) (sign-up is invite-only).

<p>
  <img src="docs/screenshots/light-feed.jpg" width="24%" alt="Feed with a training calendar and friends' workouts">
  <img src="docs/screenshots/light-workout.jpg" width="24%" alt="A workout in progress, sets ticked off as they are done">
  <img src="docs/screenshots/light-exercise.jpg" width="24%" alt="An exercise with its movement, muscles worked and instructions">
  <img src="docs/screenshots/dark-progress.jpg" width="24%" alt="Today's calorie and macro targets in the dark theme">
</p>

## What it does

**Workouts work like a gym logbook.** A stopwatch starts when you open a workout. You add exercises from a library of about 750, type in kg and reps, and tick each set off as you finish it. Routines you repeat can be saved as templates, so the next session opens with last time's numbers filled in. Every exercise has photos of its start and end position, played in turn as the movement, plus the muscles it trains on a body diagram and step-by-step instructions.

**Your only goal is a target weight.** From your sex, age, height and how active a normal day is, the app estimates what you burn (Mifflin-St Jeor). It then adjusts that with the steps you log and your workouts from the last seven days. The daily calorie target is a deficit to lose weight or a surplus to gain it, sized to reach the target by the date you pick, within safe limits. Protein, carbs and fat targets come with it, split by the diet you pick: balanced, high protein or low fat. The maths is in [`nutrition.ts`](web/src/lib/nutrition.ts) and is shared by the website and the app.

**Food logging is quick.** Foods you eat often are saved to a searchable library, and typing a few letters fills in their calories and macros.

**The feed shows what friends do.** When a friend finishes a workout, it appears in your feed straight away, and you can open it to see every set. Two calendars show the days you trained and the days your diet was on track: at least 85% of the protein target, and calories that don't miss in the wrong direction. When gaining, anything from 10% under the target upwards counts; when losing, anything up to 10% over it.

<p>
  <img src="docs/screenshots/light-diet.jpg" width="24%" alt="Diet calendar with on-track and off-track days">
  <img src="docs/screenshots/light-food.jpg" width="24%" alt="Logging food, with saved foods to pick from">
  <img src="docs/screenshots/pink-library.jpg" width="24%" alt="The saved-foods library in the pink theme">
  <img src="docs/screenshots/dark-workouts.jpg" width="24%" alt="Workout templates and history in the dark theme">
</p>

<p>
  <img src="docs/screenshots/desktop-progress.jpg" width="100%" alt="The progress page on a laptop: today's target, weight trend and training volume">
</p>

## How it is built

```mermaid
flowchart LR
  web["Website<br/>React + TypeScript"] --> caddy
  app["Android app<br/>React Native"] --> caddy
  caddy["Caddy<br/>HTTPS"] --> nginx["nginx<br/>static files"]
  nginx -- "/api, /hubs" --> api["ASP.NET Core 10 API<br/>REST + SignalR"]
  api --> db[("MySQL 8.4")]
  backup["Nightly backup"] --> db
```

Everything runs in Docker Compose on one small VPS. Caddy gets and renews the certificate; the API and the database are not reachable from outside.

- **API:** ASP.NET Core minimal APIs, one folder per feature (endpoints, service, models). Entity Framework Core with migrations that the API applies on startup. JWT authentication, passwords hashed with PBKDF2, validation errors returned as problem details with a message per field.
- **Live feed:** a SignalR hub. Each connection joins its member's own group, and a saved workout is pushed only to the groups of the friends allowed to see it. Clients reload what they missed after a reconnect, which happens a lot on phones.
- **Privacy rule in one place:** every query for entries goes through one filter, "mine, or shared by a friend". The friendship check is an `EXISTS` subquery, so it runs in SQL. Friends see how far you are towards a goal, but not the weights behind it.
- **Days in local time:** timestamps are stored in UTC, and "today" and "this week" are worked out in each member's time zone, so a late snack counts for the right day.
- **Website:** React 18, TypeScript and Vite, with Recharts for the charts. The look follows Apple's own apps: grouped lists, black and white controls, true black at night and colour kept for data, with the day's calories, protein, carbs and fat drawn as rings. Light and dark follow the device, and a pink theme can be picked under Me.
- **Android app:** React Native with Expo Router. It reuses the website's API types, calorie maths, exercise library and formatting code directly from `web/src`, so the two cannot disagree. A workout in progress is kept on the phone, so closing the app loses nothing.
- **Exercise library:** built from the public-domain [free-exercise-db](https://github.com/yuhonas/free-exercise-db) by [a small script](web/scripts/build-exercises.py), which sorts the exercises into strength, calisthenics and cardio.

## Testing and CI

The API is tested through HTTP against a real MySQL database that [Testcontainers](https://dotnet.testcontainers.org/) starts for the run: accounts, invites, friendships and privacy, workouts, food, the feed, goals and stats. The calorie maths, date handling and other client logic have unit tests in Vitest.

On every push, GitHub Actions:

- runs the backend and client tests;
- type-checks and builds the website;
- starts the whole Docker stack with production settings and checks it over HTTPS, including a login after a restart and a database backup;
- builds a signed Android APK when the app changes and publishes it as a release.

## Stack

C# · ASP.NET Core 10 · Entity Framework Core 10 · MySQL 8.4 · SignalR · React 18 · TypeScript · Vite · React Native (Expo) · Docker · Caddy · xUnit · Testcontainers · Vitest · GitHub Actions

## Repository

```
src/FitTrack.Api/     the API: Domain, Data (EF Core, migrations), Features/*, Auth
tests/                API integration tests
web/                  the website; web/src/lib holds the code shared with the app
mobile/               the Android app
deploy/               Caddy configuration and the backup script
```

To run it locally you only need Docker: `docker compose up --build`, then open <http://localhost:8080>. The API log prints an invite code for the first account.

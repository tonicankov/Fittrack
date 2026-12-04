using System.Globalization;
using FitTrack.Api.Domain;

namespace FitTrack.Api.Features.Feed;

/// <summary>The one-line texts shown in the feed. Written when the post is created.</summary>
public static class PostSummaries
{
    public static string Workout(Workout workout)
    {
        var count = workout.Exercises.Count;
        return Limit($"{workout.Name}: {count} exercise{(count == 1 ? "" : "s")}, {Duration(workout.DurationSeconds)}");
    }

    /// <summary>"45 min", "1 h 5 min", or "40 s" for very short workouts.</summary>
    public static string Duration(int seconds)
    {
        if (seconds < 60)
        {
            return $"{seconds} s";
        }

        var minutes = (int)Math.Round(seconds / 60.0, MidpointRounding.AwayFromZero);
        var hours = minutes / 60;
        return hours == 0 ? $"{minutes} min" : minutes % 60 == 0 ? $"{hours} h" : $"{hours} h {minutes % 60} min";
    }

    public static string WeightGoalReached(decimal targetKg) =>
        string.Create(CultureInfo.InvariantCulture, $"Reached the target weight of {targetKg:0.#} kg");

    public static string WeeklyTargetMet(decimal workoutsPerWeek) =>
        string.Create(CultureInfo.InvariantCulture, $"Hit the weekly goal of {workoutsPerWeek:0} workouts");

    private static string Limit(string text) => text.Length <= 200 ? text : text[..199] + "…";
}

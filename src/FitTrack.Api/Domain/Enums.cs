namespace FitTrack.Api.Domain;

public enum Visibility
{
    Private,
    Friends,
}

public enum FriendshipStatus
{
    Pending,
    Accepted,
}

public enum ExerciseKind
{
    Strength,
    Cardio,
}

public enum Sex
{
    Female,
    Male,
}

/// <summary>How much a member moves in daily life, not counting logged workouts.</summary>
public enum ActivityLevel
{
    /// <summary>Mostly sitting, e.g. a desk job.</summary>
    Sedentary,

    /// <summary>Some walking and standing.</summary>
    Light,

    /// <summary>On your feet most of the day.</summary>
    Active,

    /// <summary>Physical work.</summary>
    VeryActive,
}

public enum MealType
{
    Breakfast,
    Lunch,
    Dinner,
    Snack,
}

public enum GoalMetric
{
    BodyWeight,
    WorkoutsPerWeek,
    DailyCalories,
    DailyProtein,
}

public enum GoalStatus
{
    Active,
    Achieved,
    Archived,
}

public enum PostType
{
    WorkoutLogged,
    GoalAchieved,
    WeeklyTargetMet,
}

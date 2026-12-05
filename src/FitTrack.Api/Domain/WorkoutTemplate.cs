namespace FitTrack.Api.Domain;

/// <summary>
/// A saved routine to start workouts from. The exercises are stored as one JSON document,
/// because a template is always read and written whole.
/// </summary>
public class WorkoutTemplate
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    public required string Name { get; set; }

    public required string ExercisesJson { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

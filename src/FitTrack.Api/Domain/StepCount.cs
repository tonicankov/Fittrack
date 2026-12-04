namespace FitTrack.Api.Domain;

/// <summary>Steps walked on one day. At most one per member per day.</summary>
public class StepCount
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    public DateOnly Date { get; set; }

    public int Steps { get; set; }

    public DateTime CreatedAt { get; set; }
}

namespace FitTrack.Api.Domain;

/// <summary>A food a member saved to pick again: one portion's nutrition. Names are unique per member.</summary>
public class SavedFood
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    public required string Name { get; set; }

    public int Calories { get; set; }

    public decimal? ProteinG { get; set; }

    public decimal? CarbsG { get; set; }

    public decimal? FatG { get; set; }

    public DateTime CreatedAt { get; set; }

    /// <summary>Last time it was saved or logged; the list shows the most recent first.</summary>
    public DateTime LastUsedAt { get; set; }
}

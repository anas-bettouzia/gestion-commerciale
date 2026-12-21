namespace GestionCommerciale.Api.Entities;

public class Tax
{
    public int Id { get; set; }

    public string Label { get; set; } = string.Empty;

    public AmountType Type { get; set; }

    public decimal Value { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; }
}

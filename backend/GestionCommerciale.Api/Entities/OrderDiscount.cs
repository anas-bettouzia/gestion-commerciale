namespace GestionCommerciale.Api.Entities;

public class OrderDiscount
{
    public int Id { get; set; }

    public int OrderId { get; set; }
    public Order? Order { get; set; }

    public string Label { get; set; } = string.Empty;

    public AmountType Type { get; set; }

    /// <summary>Taux en % pour une remise en pourcentage, montant en TND pour une remise fixe.</summary>
    public decimal Value { get; set; }

    public decimal Amount { get; set; }
}

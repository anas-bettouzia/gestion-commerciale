namespace GestionCommerciale.Api.Entities;

public class OrderTax
{
    public int Id { get; set; }

    public int OrderId { get; set; }
    public Order? Order { get; set; }

    public int TaxId { get; set; }
    public Tax? Tax { get; set; }

    /// <summary>
    /// Copie de la taxe au moment de la commande, comme le prix unitaire d'une ligne :
    /// si la taxe est modifiée plus tard, les anciennes commandes gardent le bon montant.
    /// </summary>
    public string Label { get; set; } = string.Empty;
    public AmountType Type { get; set; }
    public decimal Value { get; set; }

    public decimal Amount { get; set; }
}

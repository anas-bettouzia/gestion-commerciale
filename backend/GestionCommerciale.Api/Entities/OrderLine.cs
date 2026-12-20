namespace GestionCommerciale.Api.Entities;

public class OrderLine
{
    public int Id { get; set; }

    public int OrderId { get; set; }
    public Order? Order { get; set; }

    public int ProductId { get; set; }
    public Product? Product { get; set; }

    public int Quantity { get; set; }

    /// <summary>
    /// Copie du prix du produit au moment de la commande : si le prix du produit change
    /// plus tard, les anciennes commandes gardent le bon montant.
    /// </summary>
    public decimal UnitPrice { get; set; }

    public decimal LineTotal { get; set; }
}

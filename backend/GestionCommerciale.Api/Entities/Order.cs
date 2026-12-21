namespace GestionCommerciale.Api.Entities;

public class Order
{
    public int Id { get; set; }

    public string Number { get; set; } = string.Empty;

    public int ClientId { get; set; }
    public Client? Client { get; set; }

    public DateTime OrderDate { get; set; }

    public OrderStatus Status { get; set; } = OrderStatus.Draft;

    public decimal TotalHT { get; set; }

    public decimal TotalDiscounts { get; set; }

    public decimal TotalTaxes { get; set; }

    public decimal TotalTTC { get; set; }

    public ICollection<OrderLine> Lines { get; set; } = new List<OrderLine>();

    public ICollection<OrderDiscount> Discounts { get; set; } = new List<OrderDiscount>();

    public ICollection<OrderTax> Taxes { get; set; } = new List<OrderTax>();
}

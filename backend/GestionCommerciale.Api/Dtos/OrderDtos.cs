using System.ComponentModel.DataAnnotations;

namespace GestionCommerciale.Api.Dtos;

public class OrderLineSaveDto
{
    [Range(1, int.MaxValue, ErrorMessage = "Le produit est obligatoire.")]
    public int ProductId { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "La quantité doit être supérieure à zéro.")]
    public int Quantity { get; set; }
}

public class OrderSaveDto
{
    [Range(1, int.MaxValue, ErrorMessage = "Le client est obligatoire.")]
    public int ClientId { get; set; }

    public DateTime? OrderDate { get; set; }

    [MinLength(1, ErrorMessage = "La commande doit contenir au moins une ligne.")]
    public List<OrderLineSaveDto> Lines { get; set; } = new();
}

public class OrderLineDto
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string ProductReference { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }
}

public class OrderSummaryDto
{
    public int Id { get; set; }
    public string Number { get; set; } = string.Empty;
    public int ClientId { get; set; }
    public string ClientName { get; set; } = string.Empty;
    public DateTime OrderDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public decimal TotalHT { get; set; }
    public decimal TotalTTC { get; set; }
}

public class OrderDetailsDto : OrderSummaryDto
{
    public decimal TotalVAT { get; set; }
    public List<OrderLineDto> Lines { get; set; } = new();
}

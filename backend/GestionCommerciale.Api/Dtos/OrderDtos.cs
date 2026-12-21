using System.ComponentModel.DataAnnotations;
using GestionCommerciale.Api.Entities;

namespace GestionCommerciale.Api.Dtos;

public class OrderLineSaveDto
{
    [Range(1, int.MaxValue, ErrorMessage = "Le produit est obligatoire.")]
    public int ProductId { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "La quantité doit être supérieure à zéro.")]
    public int Quantity { get; set; }
}

public class OrderDiscountSaveDto
{
    [Required(ErrorMessage = "Le libellé de la remise est obligatoire.")]
    [MaxLength(100)]
    public string Label { get; set; } = string.Empty;

    [EnumDataType(typeof(AmountType), ErrorMessage = "Le type doit être un pourcentage ou un montant fixe.")]
    public AmountType Type { get; set; }

    [Range(0.001, 1_000_000_000, ErrorMessage = "La valeur de la remise doit être supérieure à zéro.")]
    public decimal Value { get; set; }
}

public class OrderSaveDto
{
    [Range(1, int.MaxValue, ErrorMessage = "Le client est obligatoire.")]
    public int ClientId { get; set; }

    public DateTime? OrderDate { get; set; }

    [MinLength(1, ErrorMessage = "La commande doit contenir au moins une ligne.")]
    public List<OrderLineSaveDto> Lines { get; set; } = new();

    public List<OrderDiscountSaveDto> Discounts { get; set; } = new();

    public List<int> TaxIds { get; set; } = new();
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
    public decimal TotalDiscounts { get; set; }
    public decimal TotalTaxes { get; set; }
    public decimal TotalTTC { get; set; }
}

public class OrderTaxDto
{
    public int TaxId { get; set; }
    public string Label { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public decimal Value { get; set; }
    public decimal Amount { get; set; }
}

public class OrderDiscountDto
{
    public string Label { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public decimal Value { get; set; }
    public decimal Amount { get; set; }
}

public class OrderDetailsDto : OrderSummaryDto
{
    public decimal SubtotalHT { get; set; }
    public List<OrderLineDto> Lines { get; set; } = new();
    public List<OrderDiscountDto> Discounts { get; set; } = new();
    public List<OrderTaxDto> Taxes { get; set; } = new();
}

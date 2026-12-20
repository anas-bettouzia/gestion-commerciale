using System.ComponentModel.DataAnnotations;

namespace GestionCommerciale.Api.Dtos;

public class ProductSaveDto
{
    [Required(ErrorMessage = "La référence est obligatoire.")]
    [MaxLength(50)]
    public string Reference { get; set; } = string.Empty;

    [Required(ErrorMessage = "Le nom du produit est obligatoire.")]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Description { get; set; }

    [Range(0, 1_000_000_000, ErrorMessage = "Le prix unitaire HT doit être positif.")]
    public decimal UnitPriceHT { get; set; }

    [Range(0, int.MaxValue, ErrorMessage = "La quantité en stock doit être positive.")]
    public int StockQuantity { get; set; }
}

public class ProductDto
{
    public int Id { get; set; }
    public string Reference { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal UnitPriceHT { get; set; }
    public int StockQuantity { get; set; }
    public DateTime CreatedAt { get; set; }
}

using System.ComponentModel.DataAnnotations;
using GestionCommerciale.Api.Entities;

namespace GestionCommerciale.Api.Dtos;

public class TaxSaveDto
{
    [Required(ErrorMessage = "Le libellé est obligatoire.")]
    [MaxLength(100)]
    public string Label { get; set; } = string.Empty;

    [EnumDataType(typeof(AmountType), ErrorMessage = "Le type doit être un pourcentage ou un montant fixe.")]
    public AmountType Type { get; set; }

    [Range(0.001, 1_000_000_000, ErrorMessage = "La valeur de la taxe doit être supérieure à zéro.")]
    public decimal Value { get; set; }

    public bool IsActive { get; set; } = true;
}

public class TaxDto
{
    public int Id { get; set; }
    public string Label { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public decimal Value { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}

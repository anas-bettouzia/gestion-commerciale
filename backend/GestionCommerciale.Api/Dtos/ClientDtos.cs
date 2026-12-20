using System.ComponentModel.DataAnnotations;

namespace GestionCommerciale.Api.Dtos;

public class AddressDto
{
    [Required(ErrorMessage = "Le libellé de l'adresse est obligatoire (ex. Siège, Livraison).")]
    [MaxLength(50)]
    public string Label { get; set; } = string.Empty;

    [Required(ErrorMessage = "La rue est obligatoire.")]
    [MaxLength(200)]
    public string Street { get; set; } = string.Empty;

    [Required(ErrorMessage = "La ville est obligatoire.")]
    [MaxLength(100)]
    public string City { get; set; } = string.Empty;

    [MaxLength(20)]
    public string PostalCode { get; set; } = string.Empty;

    [Required(ErrorMessage = "Le pays est obligatoire.")]
    [MaxLength(100)]
    public string Country { get; set; } = string.Empty;
}

public class ClientSaveDto
{
    [Required(ErrorMessage = "Le nom est obligatoire.")]
    [MaxLength(100)]
    public string LastName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Le prénom ou la raison sociale est obligatoire.")]
    [MaxLength(150)]
    public string FirstNameOrCompany { get; set; } = string.Empty;

    [Required(ErrorMessage = "L'email est obligatoire.")]
    [EmailAddress(ErrorMessage = "L'email n'est pas valide.")]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Le téléphone est obligatoire.")]
    [RegularExpression(@"^\+?[0-9 ]{8,20}$", ErrorMessage = "Le téléphone n'est pas valide.")]
    public string Phone { get; set; } = string.Empty;

    [MinLength(1, ErrorMessage = "Le client doit avoir au moins une adresse.")]
    public List<AddressDto> Addresses { get; set; } = new();
}

public class ClientDto
{
    public int Id { get; set; }
    public string LastName { get; set; } = string.Empty;
    public string FirstNameOrCompany { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public List<AddressDto> Addresses { get; set; } = new();
    public DateTime CreatedAt { get; set; }
}

public class ClientDetailsDto : ClientDto
{
    public List<OrderSummaryDto> Orders { get; set; } = new();
}

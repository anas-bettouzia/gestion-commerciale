using System.ComponentModel.DataAnnotations;

namespace GestionCommerciale.Api.Dtos;

public class LoginRequestDto
{
    [Required(ErrorMessage = "Le nom d'utilisateur est obligatoire.")]
    public string Username { get; set; } = string.Empty;

    [Required(ErrorMessage = "Le mot de passe est obligatoire.")]
    public string Password { get; set; } = string.Empty;
}

public class LoginResponseDto
{
    public string Token { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
}

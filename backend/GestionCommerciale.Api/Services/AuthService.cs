using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using GestionCommerciale.Api.Dtos;
using GestionCommerciale.Api.Settings;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace GestionCommerciale.Api.Services;

public interface IAuthService
{
    LoginResponseDto? Login(LoginRequestDto request);
}

public class AuthService : IAuthService
{
    private readonly JwtSettings _jwt;
    private readonly DemoUserSettings _demoUser;

    public AuthService(IOptions<JwtSettings> jwt, IOptions<DemoUserSettings> demoUser)
    {
        _jwt = jwt.Value;
        _demoUser = demoUser.Value;
    }

    public LoginResponseDto? Login(LoginRequestDto request)
    {
        var validCredentials = request.Username == _demoUser.Username
                            && request.Password == _demoUser.Password;
        if (!validCredentials)
        {
            return null;
        }

        var expiresAt = DateTime.UtcNow.AddMinutes(_jwt.ExpirationMinutes);
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, request.Username),
            new Claim(ClaimTypes.Name, request.Username)
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwt.SecretKey));
        var token = new JwtSecurityToken(
            issuer: _jwt.Issuer,
            audience: _jwt.Audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));

        return new LoginResponseDto
        {
            Token = new JwtSecurityTokenHandler().WriteToken(token),
            Username = request.Username,
            ExpiresAt = expiresAt
        };
    }
}

namespace GestionCommerciale.Api.Entities;

public class Client
{
    public int Id { get; set; }

    public string LastName { get; set; } = string.Empty;

    public string FirstNameOrCompany { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string Phone { get; set; } = string.Empty;

    public ICollection<Address> Addresses { get; set; } = new List<Address>();

    public DateTime CreatedAt { get; set; }

    public ICollection<Order> Orders { get; set; } = new List<Order>();
}

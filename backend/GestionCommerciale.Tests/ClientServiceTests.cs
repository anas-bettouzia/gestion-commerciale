using GestionCommerciale.Api.Data;
using GestionCommerciale.Api.Dtos;
using GestionCommerciale.Api.Exceptions;
using GestionCommerciale.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace GestionCommerciale.Tests;

public class ClientServiceTests
{
    private static AppDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    private static AddressDto NewAddress(string label, string city) => new()
    {
        Label = label,
        Street = "1 rue de test",
        City = city,
        PostalCode = "1000",
        Country = "Tunisie"
    };

    private static ClientSaveDto NewClient(params AddressDto[] addresses) => new()
    {
        LastName = "Ben Salah",
        FirstNameOrCompany = "Société Alpha",
        Email = "contact@alpha.tn",
        Phone = "+216 71 000 000",
        Addresses = addresses.ToList()
    };

    [Fact]
    public async Task Create_WithoutAddress_IsRejected()
    {
        await using var db = CreateDbContext();
        var service = new ClientService(db);

        await Assert.ThrowsAsync<BusinessRuleException>(() => service.CreateAsync(NewClient()));
        Assert.Empty(db.Clients);
    }

    [Fact]
    public async Task Create_WithSeveralAddresses_KeepsAllOfThem_InOrder()
    {
        await using var db = CreateDbContext();
        var service = new ClientService(db);

        var created = await service.CreateAsync(NewClient(NewAddress("Siège", "Tunis"), NewAddress("Livraison", "Sfax")));
        var client = await service.GetByIdAsync(created.Id);

        Assert.Equal(new[] { "Siège", "Livraison" }, client.Addresses.Select(a => a.Label));
        Assert.Equal(new[] { "Tunis", "Sfax" }, client.Addresses.Select(a => a.City));
    }

    [Fact]
    public async Task Update_ReplacesTheAddressList()
    {
        await using var db = CreateDbContext();
        var service = new ClientService(db);
        var created = await service.CreateAsync(NewClient(NewAddress("Siège", "Tunis"), NewAddress("Livraison", "Sfax")));

        await service.UpdateAsync(created.Id, NewClient(NewAddress("Facturation", "Sousse")));
        var client = await service.GetByIdAsync(created.Id);

        var address = Assert.Single(client.Addresses);
        Assert.Equal("Facturation", address.Label);
        Assert.Equal("Sousse", address.City);
    }
}

using GestionCommerciale.Api.Data;
using GestionCommerciale.Api.Dtos;
using GestionCommerciale.Api.Entities;
using GestionCommerciale.Api.Exceptions;
using GestionCommerciale.Api.Mappings;
using Microsoft.EntityFrameworkCore;

namespace GestionCommerciale.Api.Services;

public interface IClientService
{
    Task<List<ClientDto>> GetAllAsync(string? search);
    Task<ClientDetailsDto> GetByIdAsync(int id);
    Task<ClientDto> CreateAsync(ClientSaveDto dto);
    Task<ClientDto> UpdateAsync(int id, ClientSaveDto dto);
    Task DeleteAsync(int id);
}

public class ClientService : IClientService
{
    private readonly AppDbContext _db;

    public ClientService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<ClientDto>> GetAllAsync(string? search)
    {
        var query = _db.Clients.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(c => c.LastName.Contains(term)
                                  || c.FirstNameOrCompany.Contains(term)
                                  || c.Email.Contains(term));
        }

        var clients = await query.OrderBy(c => c.LastName).ToListAsync();
        return clients.Select(c => c.ToDto()).ToList();
    }

    public async Task<ClientDetailsDto> GetByIdAsync(int id)
    {
        var client = await _db.Clients
            .AsNoTracking()
            .Include(c => c.Orders)
            .FirstOrDefaultAsync(c => c.Id == id)
            ?? throw new NotFoundException($"Le client {id} n'existe pas.");

        return client.ToDetailsDto();
    }

    public async Task<ClientDto> CreateAsync(ClientSaveDto dto)
    {
        EnsureHasAddress(dto);
        var client = new Client { CreatedAt = DateTime.UtcNow };
        dto.ApplyTo(client);

        _db.Clients.Add(client);
        await _db.SaveChangesAsync();
        return client.ToDto();
    }

    public async Task<ClientDto> UpdateAsync(int id, ClientSaveDto dto)
    {
        EnsureHasAddress(dto);
        var client = await FindAsync(id);
        dto.ApplyTo(client);

        await _db.SaveChangesAsync();
        return client.ToDto();
    }

    public async Task DeleteAsync(int id)
    {
        var client = await FindAsync(id);

        if (await _db.Orders.AnyAsync(o => o.ClientId == id))
        {
            throw new ConflictException("Ce client a des commandes : il ne peut pas être supprimé.");
        }

        _db.Clients.Remove(client);
        await _db.SaveChangesAsync();
    }

    private static void EnsureHasAddress(ClientSaveDto dto)
    {
        if (dto.Addresses.Count == 0)
        {
            throw new BusinessRuleException("Le client doit avoir au moins une adresse.");
        }
    }

    private async Task<Client> FindAsync(int id) =>
        await _db.Clients.FindAsync(id)
        ?? throw new NotFoundException($"Le client {id} n'existe pas.");
}

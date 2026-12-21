using GestionCommerciale.Api.Data;
using GestionCommerciale.Api.Dtos;
using GestionCommerciale.Api.Entities;
using GestionCommerciale.Api.Exceptions;
using GestionCommerciale.Api.Mappings;
using Microsoft.EntityFrameworkCore;

namespace GestionCommerciale.Api.Services;

public interface ITaxService
{
    Task<List<TaxDto>> GetAllAsync();
    Task<TaxDto> GetByIdAsync(int id);
    Task<TaxDto> CreateAsync(TaxSaveDto dto);
    Task<TaxDto> UpdateAsync(int id, TaxSaveDto dto);
    Task DeleteAsync(int id);
}

public class TaxService : ITaxService
{
    private readonly AppDbContext _db;

    public TaxService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<TaxDto>> GetAllAsync()
    {
        var taxes = await _db.Taxes.AsNoTracking().OrderBy(t => t.Label).ToListAsync();
        return taxes.Select(t => t.ToDto()).ToList();
    }

    public async Task<TaxDto> GetByIdAsync(int id)
    {
        var tax = await _db.Taxes.AsNoTracking().FirstOrDefaultAsync(t => t.Id == id)
            ?? throw new NotFoundException($"La taxe {id} n'existe pas.");
        return tax.ToDto();
    }

    public async Task<TaxDto> CreateAsync(TaxSaveDto dto)
    {
        OrderCalculator.EnsureValidValue("taxe", dto.Type, dto.Value);

        var tax = new Tax { CreatedAt = DateTime.UtcNow };
        dto.ApplyTo(tax);

        _db.Taxes.Add(tax);
        await _db.SaveChangesAsync();
        return tax.ToDto();
    }

    public async Task<TaxDto> UpdateAsync(int id, TaxSaveDto dto)
    {
        var tax = await FindAsync(id);
        OrderCalculator.EnsureValidValue("taxe", dto.Type, dto.Value);

        dto.ApplyTo(tax);
        await _db.SaveChangesAsync();
        return tax.ToDto();
    }

    public async Task DeleteAsync(int id)
    {
        var tax = await FindAsync(id);

        if (await _db.OrderTaxes.AnyAsync(t => t.TaxId == id))
        {
            throw new ConflictException("Cette taxe est utilisée dans des commandes : désactivez-la plutôt que de la supprimer.");
        }

        _db.Taxes.Remove(tax);
        await _db.SaveChangesAsync();
    }

    private async Task<Tax> FindAsync(int id) =>
        await _db.Taxes.FindAsync(id)
        ?? throw new NotFoundException($"La taxe {id} n'existe pas.");
}

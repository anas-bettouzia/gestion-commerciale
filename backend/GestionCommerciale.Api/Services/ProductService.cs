using GestionCommerciale.Api.Data;
using GestionCommerciale.Api.Dtos;
using GestionCommerciale.Api.Entities;
using GestionCommerciale.Api.Exceptions;
using GestionCommerciale.Api.Mappings;
using Microsoft.EntityFrameworkCore;

namespace GestionCommerciale.Api.Services;

public interface IProductService
{
    Task<List<ProductDto>> GetAllAsync(string? search);
    Task<ProductDto> GetByIdAsync(int id);
    Task<ProductDto> CreateAsync(ProductSaveDto dto);
    Task<ProductDto> UpdateAsync(int id, ProductSaveDto dto);
    Task DeleteAsync(int id);
}

public class ProductService : IProductService
{
    private readonly AppDbContext _db;

    public ProductService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<ProductDto>> GetAllAsync(string? search)
    {
        var query = _db.Products.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(p => p.Reference.Contains(term) || p.Name.Contains(term));
        }

        var products = await query.OrderBy(p => p.Name).ToListAsync();
        return products.Select(p => p.ToDto()).ToList();
    }

    public async Task<ProductDto> GetByIdAsync(int id)
    {
        var product = await _db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id)
            ?? throw new NotFoundException($"Le produit {id} n'existe pas.");
        return product.ToDto();
    }

    public async Task<ProductDto> CreateAsync(ProductSaveDto dto)
    {
        await EnsureReferenceIsFreeAsync(dto.Reference, currentProductId: null);

        var product = new Product { CreatedAt = DateTime.UtcNow };
        dto.ApplyTo(product);

        _db.Products.Add(product);
        await _db.SaveChangesAsync();
        return product.ToDto();
    }

    public async Task<ProductDto> UpdateAsync(int id, ProductSaveDto dto)
    {
        var product = await FindAsync(id);
        await EnsureReferenceIsFreeAsync(dto.Reference, currentProductId: id);

        dto.ApplyTo(product);
        await _db.SaveChangesAsync();
        return product.ToDto();
    }

    public async Task DeleteAsync(int id)
    {
        var product = await FindAsync(id);

        if (await _db.OrderLines.AnyAsync(l => l.ProductId == id))
        {
            throw new ConflictException("Ce produit est utilisé dans des commandes : il ne peut pas être supprimé.");
        }

        _db.Products.Remove(product);
        await _db.SaveChangesAsync();
    }

    private async Task EnsureReferenceIsFreeAsync(string reference, int? currentProductId)
    {
        var normalized = reference.Trim();
        var alreadyUsed = await _db.Products.AnyAsync(p => p.Reference == normalized && p.Id != currentProductId);
        if (alreadyUsed)
        {
            throw new ConflictException($"La référence « {normalized} » est déjà utilisée.");
        }
    }

    private async Task<Product> FindAsync(int id) =>
        await _db.Products.FindAsync(id)
        ?? throw new NotFoundException($"Le produit {id} n'existe pas.");
}

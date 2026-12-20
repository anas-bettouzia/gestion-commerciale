using GestionCommerciale.Api.Data;
using GestionCommerciale.Api.Dtos;
using GestionCommerciale.Api.Entities;
using GestionCommerciale.Api.Exceptions;
using GestionCommerciale.Api.Mappings;
using Microsoft.EntityFrameworkCore;

namespace GestionCommerciale.Api.Services;

public interface IOrderService
{
    Task<List<OrderSummaryDto>> GetAllAsync(OrderStatus? status);
    Task<OrderDetailsDto> GetByIdAsync(int id);
    Task<OrderDetailsDto> CreateAsync(OrderSaveDto dto);
    Task<OrderDetailsDto> UpdateAsync(int id, OrderSaveDto dto);
    Task DeleteAsync(int id);
    Task<OrderDetailsDto> ValidateAsync(int id);
    Task<OrderDetailsDto> CancelAsync(int id);
}

public class OrderService : IOrderService
{
    private readonly AppDbContext _db;

    public OrderService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<OrderSummaryDto>> GetAllAsync(OrderStatus? status)
    {
        var query = _db.Orders.AsNoTracking().Include(o => o.Client).AsQueryable();

        if (status.HasValue)
        {
            query = query.Where(o => o.Status == status.Value);
        }

        var orders = await query.OrderByDescending(o => o.OrderDate).ThenByDescending(o => o.Id).ToListAsync();
        return orders.Select(o => o.ToSummaryDto()).ToList();
    }

    public async Task<OrderDetailsDto> GetByIdAsync(int id)
    {
        var order = await LoadOrderAsync(id, tracking: false);
        return order.ToDetailsDto();
    }

    public async Task<OrderDetailsDto> CreateAsync(OrderSaveDto dto)
    {
        await EnsureClientExistsAsync(dto.ClientId);
        var lines = await BuildLinesAsync(dto.Lines);

        var order = new Order
        {
            ClientId = dto.ClientId,
            OrderDate = dto.OrderDate ?? DateTime.UtcNow,
            Status = OrderStatus.Draft,
            Lines = lines
        };
        OrderPricing.ApplyTotals(order);

        // Deux enregistrements dans une transaction : le numéro de commande utilise l'Id généré par SQL Server.
        await using var transaction = await _db.Database.BeginTransactionAsync();
        _db.Orders.Add(order);
        await _db.SaveChangesAsync();

        order.Number = $"CMD-{order.OrderDate:yyyy}-{order.Id:D5}";
        await _db.SaveChangesAsync();
        await transaction.CommitAsync();

        return await GetByIdAsync(order.Id);
    }

    public async Task<OrderDetailsDto> UpdateAsync(int id, OrderSaveDto dto)
    {
        var order = await LoadOrderAsync(id, tracking: true);
        EnsureIsDraft(order, "modifiée");

        await EnsureClientExistsAsync(dto.ClientId);
        var newLines = await BuildLinesAsync(dto.Lines);

        _db.OrderLines.RemoveRange(order.Lines);
        order.Lines = newLines;
        order.ClientId = dto.ClientId;
        order.OrderDate = dto.OrderDate ?? order.OrderDate;
        OrderPricing.ApplyTotals(order);

        await _db.SaveChangesAsync();
        return await GetByIdAsync(order.Id);
    }

    public async Task DeleteAsync(int id)
    {
        var order = await LoadOrderAsync(id, tracking: true);

        if (order.Status == OrderStatus.Validated)
        {
            throw new ConflictException("Une commande validée ne peut pas être supprimée : annulez-la d'abord.");
        }

        _db.Orders.Remove(order);
        await _db.SaveChangesAsync();
    }

    public async Task<OrderDetailsDto> ValidateAsync(int id)
    {
        var order = await LoadOrderAsync(id, tracking: true);
        EnsureIsDraft(order, "validée");

        if (order.Lines.Count == 0)
        {
            throw new BusinessRuleException("Impossible de valider une commande sans ligne.");
        }

        // Le stock a pu changer depuis la création de la commande : on le revérifie ici.
        foreach (var line in order.Lines)
        {
            EnsureEnoughStock(line.Product!, line.Quantity);
        }

        foreach (var line in order.Lines)
        {
            line.Product!.StockQuantity -= line.Quantity;
        }

        order.Status = OrderStatus.Validated;
        await _db.SaveChangesAsync();
        return order.ToDetailsDto();
    }

    public async Task<OrderDetailsDto> CancelAsync(int id)
    {
        var order = await LoadOrderAsync(id, tracking: true);

        if (order.Status == OrderStatus.Cancelled)
        {
            throw new BusinessRuleException("Cette commande est déjà annulée.");
        }

        if (order.Status == OrderStatus.Validated)
        {
            foreach (var line in order.Lines)
            {
                line.Product!.StockQuantity += line.Quantity;
            }
        }

        order.Status = OrderStatus.Cancelled;
        await _db.SaveChangesAsync();
        return order.ToDetailsDto();
    }

    private async Task<Order> LoadOrderAsync(int id, bool tracking)
    {
        var query = _db.Orders
            .Include(o => o.Client)
            .Include(o => o.Lines).ThenInclude(l => l.Product)
            .AsQueryable();

        if (!tracking)
        {
            query = query.AsNoTracking();
        }

        return await query.FirstOrDefaultAsync(o => o.Id == id)
            ?? throw new NotFoundException($"La commande {id} n'existe pas.");
    }

    private async Task EnsureClientExistsAsync(int clientId)
    {
        if (!await _db.Clients.AnyAsync(c => c.Id == clientId))
        {
            throw new BusinessRuleException("Une commande doit être associée à un client existant.");
        }
    }

    private async Task<List<OrderLine>> BuildLinesAsync(List<OrderLineSaveDto> requestedLines)
    {
        if (requestedLines.Count == 0)
        {
            throw new BusinessRuleException("La commande doit contenir au moins une ligne.");
        }

        if (requestedLines.Any(l => l.Quantity <= 0))
        {
            throw new BusinessRuleException("La quantité de chaque ligne doit être supérieure à zéro.");
        }

        // Si le même produit est ajouté deux fois, on additionne les quantités.
        var quantitiesByProduct = requestedLines
            .GroupBy(l => l.ProductId)
            .ToDictionary(g => g.Key, g => g.Sum(l => l.Quantity));

        var products = await _db.Products
            .Where(p => quantitiesByProduct.Keys.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id);

        var lines = new List<OrderLine>();
        foreach (var (productId, quantity) in quantitiesByProduct)
        {
            if (!products.TryGetValue(productId, out var product))
            {
                throw new BusinessRuleException($"Le produit {productId} n'existe pas.");
            }

            EnsureEnoughStock(product, quantity);

            lines.Add(new OrderLine
            {
                ProductId = product.Id,
                Product = product,
                Quantity = quantity,
                UnitPrice = product.UnitPriceHT,
                LineTotal = OrderPricing.LineTotal(quantity, product.UnitPriceHT)
            });
        }

        return lines;
    }

    private static void EnsureEnoughStock(Product product, int quantity)
    {
        if (quantity > product.StockQuantity)
        {
            throw new BusinessRuleException(
                $"Stock insuffisant pour « {product.Name} » : {quantity} demandé(s), {product.StockQuantity} disponible(s).");
        }
    }

    private static void EnsureIsDraft(Order order, string action)
    {
        if (order.Status != OrderStatus.Draft)
        {
            throw new BusinessRuleException($"Seule une commande en brouillon peut être {action}.");
        }
    }
}

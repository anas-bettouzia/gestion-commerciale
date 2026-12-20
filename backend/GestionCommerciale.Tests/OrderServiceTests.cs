using GestionCommerciale.Api.Data;
using GestionCommerciale.Api.Dtos;
using GestionCommerciale.Api.Entities;
using GestionCommerciale.Api.Exceptions;
using GestionCommerciale.Api.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace GestionCommerciale.Tests;

public class OrderServiceTests
{
    private static AppDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;
        return new AppDbContext(options);
    }

    private static async Task<AppDbContext> CreateSeededDbAsync()
    {
        var db = CreateDbContext();
        db.Clients.Add(new Client { Id = 1, LastName = "Ben Salah", FirstNameOrCompany = "Alpha", Email = "a@a.tn", Phone = "71000000" });
        db.Products.AddRange(
            new Product { Id = 1, Reference = "PRD-001", Name = "Clavier", UnitPriceHT = 45.5m, StockQuantity = 10 },
            new Product { Id = 2, Reference = "PRD-002", Name = "Souris", UnitPriceHT = 20m, StockQuantity = 5 });
        await db.SaveChangesAsync();
        return db;
    }

    private static OrderSaveDto NewOrder(int clientId, params (int productId, int quantity)[] lines) => new()
    {
        ClientId = clientId,
        Lines = lines.Select(l => new OrderLineSaveDto { ProductId = l.productId, Quantity = l.quantity }).ToList()
    };

    [Fact]
    public async Task Create_ComputesLineTotals_TotalHT_And_TotalTTC()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);

        var order = await service.CreateAsync(NewOrder(1, (1, 2), (2, 3)));

        Assert.Equal(91m, order.Lines.Single(l => l.ProductId == 1).LineTotal);   // 2 × 45,5
        Assert.Equal(60m, order.Lines.Single(l => l.ProductId == 2).LineTotal);   // 3 × 20
        Assert.Equal(151m, order.TotalHT);
        Assert.Equal(179.69m, order.TotalTTC);                                     // 151 × 1,19
        Assert.Equal("Draft", order.Status);
        Assert.StartsWith("CMD-", order.Number);
    }

    [Fact]
    public async Task Create_WithoutExistingClient_IsRejected()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);

        await Assert.ThrowsAsync<BusinessRuleException>(() => service.CreateAsync(NewOrder(99, (1, 1))));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-3)]
    public async Task Create_WithQuantityZeroOrNegative_IsRejected(int quantity)
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);

        await Assert.ThrowsAsync<BusinessRuleException>(() => service.CreateAsync(NewOrder(1, (1, quantity))));
    }

    [Fact]
    public async Task Create_WithQuantityAboveStock_IsRejected()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);

        await Assert.ThrowsAsync<BusinessRuleException>(() => service.CreateAsync(NewOrder(1, (2, 3), (2, 3))));
    }

    [Fact]
    public async Task Validate_DecreasesStock_And_SetsStatusValidated()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var order = await service.CreateAsync(NewOrder(1, (1, 4), (2, 5)));

        var validated = await service.ValidateAsync(order.Id);

        Assert.Equal("Validated", validated.Status);
        Assert.Equal(6, (await db.Products.FindAsync(1))!.StockQuantity);
        Assert.Equal(0, (await db.Products.FindAsync(2))!.StockQuantity);
    }

    [Fact]
    public async Task Validate_WhenStockChangedMeanwhile_IsRejected_And_StockUnchanged()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var order = await service.CreateAsync(NewOrder(1, (2, 5)));

        var souris = await db.Products.FindAsync(2);
        souris!.StockQuantity = 2;
        await db.SaveChangesAsync();

        await Assert.ThrowsAsync<BusinessRuleException>(() => service.ValidateAsync(order.Id));
        Assert.Equal(2, (await db.Products.FindAsync(2))!.StockQuantity);
    }

    [Fact]
    public async Task ValidatedOrder_CannotBeModified_NorDeleted()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var order = await service.CreateAsync(NewOrder(1, (1, 1)));
        await service.ValidateAsync(order.Id);

        await Assert.ThrowsAsync<BusinessRuleException>(() => service.UpdateAsync(order.Id, NewOrder(1, (1, 2))));
        await Assert.ThrowsAsync<ConflictException>(() => service.DeleteAsync(order.Id));
    }

    [Fact]
    public async Task Cancel_ValidatedOrder_RestoresStock()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var order = await service.CreateAsync(NewOrder(1, (1, 3)));
        await service.ValidateAsync(order.Id);

        var cancelled = await service.CancelAsync(order.Id);

        Assert.Equal("Cancelled", cancelled.Status);
        Assert.Equal(10, (await db.Products.FindAsync(1))!.StockQuantity);
    }

    [Fact]
    public void OrderPricing_ComputesTTC_WithVat19()
    {
        var order = new Order
        {
            Lines = new List<OrderLine>
            {
                new() { Quantity = 2, UnitPrice = 50m },
                new() { Quantity = 1, UnitPrice = 100m }
            }
        };

        OrderPricing.ApplyTotals(order);

        Assert.Equal(200m, order.TotalHT);
        Assert.Equal(238m, order.TotalTTC);
    }
}

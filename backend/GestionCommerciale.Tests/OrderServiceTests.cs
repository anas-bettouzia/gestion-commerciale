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
        db.Taxes.AddRange(
            new Tax { Id = 1, Label = "TVA", Type = AmountType.Percentage, Value = 19m },
            new Tax { Id = 2, Label = "Timbre fiscal", Type = AmountType.FixedAmount, Value = 1m },
            new Tax { Id = 3, Label = "Ancienne taxe", Type = AmountType.Percentage, Value = 5m, IsActive = false });
        await db.SaveChangesAsync();
        return db;
    }

    private const int Vat = 1;
    private const int StampDuty = 2;
    private const int InactiveTax = 3;

    private static OrderSaveDto NewOrder(int clientId, params (int productId, int quantity)[] lines) => new()
    {
        ClientId = clientId,
        Lines = lines.Select(l => new OrderLineSaveDto { ProductId = l.productId, Quantity = l.quantity }).ToList(),
        TaxIds = new List<int> { Vat }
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
    public async Task Create_WithSeveralTaxes_AddsEachTaxToTotalTTC()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var dto = NewOrder(1, (1, 2), (2, 3));
        dto.TaxIds = new List<int> { Vat, StampDuty };

        var order = await service.CreateAsync(dto);

        Assert.Equal(151m, order.TotalHT);
        Assert.Equal(28.69m, order.Taxes.Single(t => t.TaxId == Vat).Amount);      // 151 × 19 %
        Assert.Equal(1m, order.Taxes.Single(t => t.TaxId == StampDuty).Amount);    // montant fixe
        Assert.Equal(29.69m, order.TotalTaxes);
        Assert.Equal(180.69m, order.TotalTTC);
    }

    [Fact]
    public async Task Create_WithDiscounts_AppliesThemBeforeTaxes()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var dto = NewOrder(1, (1, 2), (2, 3));
        dto.Discounts = new List<OrderDiscountSaveDto>
        {
            new() { Label = "Remise fidélité", Type = AmountType.Percentage, Value = 10m },
            new() { Label = "Geste commercial", Type = AmountType.FixedAmount, Value = 1m }
        };

        var order = await service.CreateAsync(dto);

        Assert.Equal(151m, order.SubtotalHT);
        Assert.Equal(16.1m, order.TotalDiscounts);   // 15,1 (10 % de 151) + 1
        Assert.Equal(134.9m, order.TotalHT);
        Assert.Equal(160.531m, order.TotalTTC);      // 134,9 + 19 % de TVA
    }

    [Fact]
    public async Task Create_WithDiscountsAboveLinesTotal_IsRejected()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var dto = NewOrder(1, (2, 1));
        dto.Discounts = new List<OrderDiscountSaveDto>
        {
            new() { Label = "Remise", Type = AmountType.FixedAmount, Value = 25m }
        };

        await Assert.ThrowsAsync<BusinessRuleException>(() => service.CreateAsync(dto));
    }

    [Fact]
    public async Task Create_WithInactiveTax_IsRejected()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var dto = NewOrder(1, (1, 1));
        dto.TaxIds = new List<int> { Vat, InactiveTax };

        await Assert.ThrowsAsync<BusinessRuleException>(() => service.CreateAsync(dto));
    }

    [Fact]
    public async Task Create_WithSameTaxTwice_AppliesItOnce()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var dto = NewOrder(1, (1, 2), (2, 3));
        dto.TaxIds = new List<int> { Vat, Vat };

        var order = await service.CreateAsync(dto);

        Assert.Single(order.Taxes);
        Assert.Equal(179.69m, order.TotalTTC);
    }

    [Fact]
    public async Task Create_WithoutTaxesNorDiscounts_TotalTTCEqualsTotalHT()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var dto = NewOrder(1, (1, 2), (2, 3));
        dto.TaxIds = new List<int>();

        var order = await service.CreateAsync(dto);

        Assert.Equal(0m, order.TotalDiscounts);
        Assert.Equal(0m, order.TotalTaxes);
        Assert.Equal(151m, order.TotalHT);
        Assert.Equal(151m, order.TotalTTC);
    }

    [Fact]
    public async Task Create_WithSeveralPercentageDiscounts_ComputesEachOnTheLinesTotal()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var dto = NewOrder(1, (1, 2), (2, 3));
        dto.Discounts = new List<OrderDiscountSaveDto>
        {
            new() { Label = "Remise fidélité", Type = AmountType.Percentage, Value = 10m },
            new() { Label = "Remise volume", Type = AmountType.Percentage, Value = 5m }
        };

        var order = await service.CreateAsync(dto);

        Assert.Equal(22.65m, order.TotalDiscounts);   // 15,1 + 7,55 : 15 % de 151, pas en cascade
        Assert.Equal(128.35m, order.TotalHT);
    }

    [Fact]
    public async Task Create_WithDiscountEqualToLinesTotal_KeepsOnlyFixedTaxes()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var dto = NewOrder(1, (2, 1));
        dto.Discounts = new List<OrderDiscountSaveDto>
        {
            new() { Label = "Offert", Type = AmountType.Percentage, Value = 100m }
        };
        dto.TaxIds = new List<int> { Vat, StampDuty };

        var order = await service.CreateAsync(dto);

        Assert.Equal(0m, order.TotalHT);
        Assert.Equal(1m, order.TotalTTC);   // TVA à 0, timbre fiscal toujours dû
    }

    [Theory]
    [InlineData(AmountType.Percentage, -5)]
    [InlineData(AmountType.FixedAmount, -10)]
    [InlineData(AmountType.FixedAmount, 0)]
    [InlineData(AmountType.Percentage, 150)]
    public async Task Create_WithInvalidDiscountValue_IsRejected(AmountType type, int value)
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var dto = NewOrder(1, (1, 1));
        dto.Discounts = new List<OrderDiscountSaveDto>
        {
            new() { Label = "Remise", Type = type, Value = value }
        };

        await Assert.ThrowsAsync<BusinessRuleException>(() => service.CreateAsync(dto));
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
    public async Task Update_RecalculatesAllTotals()
    {
        await using var db = await CreateSeededDbAsync();
        var service = new OrderService(db);
        var order = await service.CreateAsync(NewOrder(1, (1, 2), (2, 3)));

        var dto = NewOrder(1, (1, 4));
        dto.Discounts = new List<OrderDiscountSaveDto>
        {
            new() { Label = "Geste commercial", Type = AmountType.FixedAmount, Value = 2m }
        };
        dto.TaxIds = new List<int> { Vat, StampDuty };
        var updated = await service.UpdateAsync(order.Id, dto);

        Assert.Equal(182m, updated.SubtotalHT);       // 4 × 45,5
        Assert.Equal(2m, updated.TotalDiscounts);
        Assert.Equal(180m, updated.TotalHT);
        Assert.Equal(35.2m, updated.TotalTaxes);      // 34,2 (19 % de 180) + 1
        Assert.Equal(215.2m, updated.TotalTTC);
    }

    [Fact]
    public void OrderCalculator_ProducesTheFourTotals()
    {
        var order = new Order
        {
            Lines = new List<OrderLine>
            {
                new() { Quantity = 2, UnitPrice = 50m },
                new() { Quantity = 1, UnitPrice = 100m }
            },
            Discounts = new List<OrderDiscount>
            {
                new() { Type = AmountType.Percentage, Value = 10m },
                new() { Type = AmountType.FixedAmount, Value = 5m }
            },
            Taxes = new List<OrderTax>
            {
                new() { Type = AmountType.Percentage, Value = 19m },
                new() { Type = AmountType.FixedAmount, Value = 1m }
            }
        };

        OrderCalculator.Recalculate(order);

        Assert.Equal(25m, order.TotalDiscounts);   // 20 (10 % de 200) + 5
        Assert.Equal(175m, order.TotalHT);
        Assert.Equal(34.25m, order.TotalTaxes);    // 33,25 (19 % de 175) + 1
        Assert.Equal(209.25m, order.TotalTTC);
    }
}

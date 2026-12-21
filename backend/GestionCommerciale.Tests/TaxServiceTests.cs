using GestionCommerciale.Api.Data;
using GestionCommerciale.Api.Dtos;
using GestionCommerciale.Api.Entities;
using GestionCommerciale.Api.Exceptions;
using GestionCommerciale.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace GestionCommerciale.Tests;

public class TaxServiceTests
{
    private static AppDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    [Theory]
    [InlineData(AmountType.Percentage, 120)]
    [InlineData(AmountType.Percentage, -5)]
    [InlineData(AmountType.FixedAmount, -1)]
    [InlineData(AmountType.FixedAmount, 0)]
    public async Task Create_WithInvalidValue_IsRejected(AmountType type, int value)
    {
        await using var db = CreateDbContext();
        var service = new TaxService(db);
        var dto = new TaxSaveDto { Label = "Taxe", Type = type, Value = value };

        await Assert.ThrowsAsync<BusinessRuleException>(() => service.CreateAsync(dto));
        Assert.Empty(db.Taxes);
    }

    [Fact]
    public async Task Delete_TaxUsedInAnOrder_IsRejected()
    {
        await using var db = CreateDbContext();
        db.Taxes.Add(new Tax { Id = 1, Label = "TVA", Type = AmountType.Percentage, Value = 19m });
        db.OrderTaxes.Add(new OrderTax { OrderId = 1, TaxId = 1, Label = "TVA", Type = AmountType.Percentage, Value = 19m });
        await db.SaveChangesAsync();
        var service = new TaxService(db);

        await Assert.ThrowsAsync<ConflictException>(() => service.DeleteAsync(1));
    }
}

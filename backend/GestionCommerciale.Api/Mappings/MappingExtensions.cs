using GestionCommerciale.Api.Dtos;
using GestionCommerciale.Api.Entities;

namespace GestionCommerciale.Api.Mappings;

public static class MappingExtensions
{
    /// <summary>
    /// Les dates sont enregistrées en UTC. SQL Server ne garde pas cette information :
    /// on la remet à la lecture pour que le front affiche la bonne heure locale.
    /// </summary>
    private static DateTime AsUtc(this DateTime date) => DateTime.SpecifyKind(date, DateTimeKind.Utc);

    public static AddressDto ToDto(this Address address) => new()
    {
        Label = address.Label,
        Street = address.Street,
        City = address.City,
        PostalCode = address.PostalCode,
        Country = address.Country
    };

    public static Address ToEntity(this AddressDto dto) => new()
    {
        Label = dto.Label.Trim(),
        Street = dto.Street.Trim(),
        City = dto.City.Trim(),
        PostalCode = dto.PostalCode.Trim(),
        Country = dto.Country.Trim()
    };

    public static ClientDto ToDto(this Client client) => FillClientDto(new ClientDto(), client);

    public static ClientDetailsDto ToDetailsDto(this Client client)
    {
        var dto = FillClientDto(new ClientDetailsDto(), client);
        dto.Orders = client.Orders
            .OrderByDescending(o => o.OrderDate)
            .Select(o => o.ToSummaryDto())
            .ToList();
        return dto;
    }

    private static T FillClientDto<T>(T dto, Client client) where T : ClientDto
    {
        dto.Id = client.Id;
        dto.LastName = client.LastName;
        dto.FirstNameOrCompany = client.FirstNameOrCompany;
        dto.Email = client.Email;
        dto.Phone = client.Phone;
        dto.Addresses = client.Addresses
            .OrderBy(a => a.Id)
            .Select(a => a.ToDto())
            .ToList();
        dto.CreatedAt = client.CreatedAt.AsUtc();
        return dto;
    }

    public static void ApplyTo(this ClientSaveDto dto, Client client)
    {
        client.LastName = dto.LastName.Trim();
        client.FirstNameOrCompany = dto.FirstNameOrCompany.Trim();
        client.Email = dto.Email.Trim();
        client.Phone = dto.Phone.Trim();
        // La liste envoyée remplace l'ancienne : EF Core supprime les adresses retirées et ajoute les nouvelles.
        client.Addresses.Clear();
        foreach (var address in dto.Addresses)
        {
            client.Addresses.Add(address.ToEntity());
        }
    }

    public static ProductDto ToDto(this Product product) => new()
    {
        Id = product.Id,
        Reference = product.Reference,
        Name = product.Name,
        Description = product.Description,
        UnitPriceHT = product.UnitPriceHT,
        StockQuantity = product.StockQuantity,
        CreatedAt = product.CreatedAt.AsUtc()
    };

    public static void ApplyTo(this ProductSaveDto dto, Product product)
    {
        product.Reference = dto.Reference.Trim();
        product.Name = dto.Name.Trim();
        product.Description = dto.Description?.Trim();
        product.UnitPriceHT = dto.UnitPriceHT;
        product.StockQuantity = dto.StockQuantity;
    }

    public static TaxDto ToDto(this Tax tax) => new()
    {
        Id = tax.Id,
        Label = tax.Label,
        Type = tax.Type.ToString(),
        Value = tax.Value,
        IsActive = tax.IsActive,
        CreatedAt = tax.CreatedAt.AsUtc()
    };

    public static void ApplyTo(this TaxSaveDto dto, Tax tax)
    {
        tax.Label = dto.Label.Trim();
        tax.Type = dto.Type;
        tax.Value = dto.Value;
        tax.IsActive = dto.IsActive;
    }

    public static OrderSummaryDto ToSummaryDto(this Order order) => FillOrderSummary(new OrderSummaryDto(), order);

    public static OrderDetailsDto ToDetailsDto(this Order order)
    {
        var dto = FillOrderSummary(new OrderDetailsDto(), order);
        dto.SubtotalHT = order.Lines.Sum(l => l.LineTotal);
        dto.Discounts = order.Discounts.OrderBy(d => d.Id).Select(discount => new OrderDiscountDto
        {
            Label = discount.Label,
            Type = discount.Type.ToString(),
            Value = discount.Value,
            Amount = discount.Amount
        }).ToList();
        dto.Taxes = order.Taxes.OrderBy(t => t.Id).Select(tax => new OrderTaxDto
        {
            TaxId = tax.TaxId,
            Label = tax.Label,
            Type = tax.Type.ToString(),
            Value = tax.Value,
            Amount = tax.Amount
        }).ToList();
        dto.Lines = order.Lines.Select(line => new OrderLineDto
        {
            Id = line.Id,
            ProductId = line.ProductId,
            ProductReference = line.Product?.Reference ?? string.Empty,
            ProductName = line.Product?.Name ?? string.Empty,
            Quantity = line.Quantity,
            UnitPrice = line.UnitPrice,
            LineTotal = line.LineTotal
        }).ToList();
        return dto;
    }

    private static T FillOrderSummary<T>(T dto, Order order) where T : OrderSummaryDto
    {
        dto.Id = order.Id;
        dto.Number = order.Number;
        dto.ClientId = order.ClientId;
        dto.ClientName = order.Client is null
            ? string.Empty
            : $"{order.Client.LastName} {order.Client.FirstNameOrCompany}";
        dto.OrderDate = order.OrderDate.AsUtc();
        dto.Status = order.Status.ToString();
        dto.TotalHT = order.TotalHT;
        dto.TotalDiscounts = order.TotalDiscounts;
        dto.TotalTaxes = order.TotalTaxes;
        dto.TotalTTC = order.TotalTTC;
        return dto;
    }
}

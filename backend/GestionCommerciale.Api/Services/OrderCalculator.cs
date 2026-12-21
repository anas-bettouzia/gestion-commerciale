using GestionCommerciale.Api.Entities;
using GestionCommerciale.Api.Exceptions;

namespace GestionCommerciale.Api.Services;

public static class OrderCalculator
{
    public static decimal LineTotal(int quantity, decimal unitPrice) => quantity * unitPrice;

    public static decimal Amount(AmountType type, decimal value, decimal baseAmount) =>
        Math.Round(type == AmountType.Percentage ? baseAmount * value / 100 : value, 3);

    public static void EnsureValidValue(string kind, AmountType type, decimal value)
    {
        if (value <= 0)
        {
            throw new BusinessRuleException($"La valeur d'une {kind} doit être supérieure à zéro.");
        }

        if (type == AmountType.Percentage && value > 100)
        {
            throw new BusinessRuleException($"Une {kind} en pourcentage ne peut pas dépasser 100 %.");
        }
    }

    public static void Recalculate(Order order)
    {
        foreach (var line in order.Lines)
        {
            line.LineTotal = LineTotal(line.Quantity, line.UnitPrice);
        }

        var linesTotal = order.Lines.Sum(l => l.LineTotal);
        foreach (var discount in order.Discounts)
        {
            discount.Amount = Amount(discount.Type, discount.Value, linesTotal);
        } 
        order.TotalDiscounts = order.Discounts.Sum(d => d.Amount);
        order.TotalHT = linesTotal - order.TotalDiscounts;

        foreach (var tax in order.Taxes)
        {
            tax.Amount = Amount(tax.Type, tax.Value, order.TotalHT);
        }

        order.TotalTaxes = order.Taxes.Sum(t => t.Amount);
        order.TotalTTC = order.TotalHT + order.TotalTaxes;
    }
}

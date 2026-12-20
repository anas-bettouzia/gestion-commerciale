using GestionCommerciale.Api.Entities;

namespace GestionCommerciale.Api.Services;

public static class OrderPricing
{
    public const decimal VatRate = 0.19m;

    public static decimal LineTotal(int quantity, decimal unitPrice) => quantity * unitPrice;

    public static void ApplyTotals(Order order)
    {
        foreach (var line in order.Lines)
        {
            line.LineTotal = LineTotal(line.Quantity, line.UnitPrice);
        }

        order.TotalHT = order.Lines.Sum(l => l.LineTotal);
        order.TotalTTC = Math.Round(order.TotalHT * (1 + VatRate), 3);
    }
}

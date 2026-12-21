using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GestionCommerciale.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class OrderTotals : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "TotalDiscounts",
                table: "Orders",
                type: "decimal(18,3)",
                precision: 18,
                scale: 3,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "TotalTaxes",
                table: "Orders",
                type: "decimal(18,3)",
                precision: 18,
                scale: 3,
                nullable: false,
                defaultValue: 0m);

            // Reprise des données : les commandes existantes reçoivent leurs totaux de remises et de taxes.
            migrationBuilder.Sql(@"
                EXEC(N'UPDATE Orders SET
                    TotalDiscounts = ISNULL((SELECT SUM(d.Amount) FROM OrderDiscounts d WHERE d.OrderId = Orders.Id), 0),
                    TotalTaxes = TotalTTC - TotalHT')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TotalDiscounts",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "TotalTaxes",
                table: "Orders");
        }
    }
}

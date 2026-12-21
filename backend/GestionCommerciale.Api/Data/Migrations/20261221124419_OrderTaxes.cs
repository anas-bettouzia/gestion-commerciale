using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GestionCommerciale.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class OrderTaxes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Taxes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Label = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Type = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Value = table.Column<decimal>(type: "decimal(18,3)", precision: 18, scale: 3, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Taxes", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "OrderTaxes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OrderId = table.Column<int>(type: "int", nullable: false),
                    TaxId = table.Column<int>(type: "int", nullable: false),
                    Label = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Type = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Value = table.Column<decimal>(type: "decimal(18,3)", precision: 18, scale: 3, nullable: false),
                    Amount = table.Column<decimal>(type: "decimal(18,3)", precision: 18, scale: 3, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrderTaxes", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OrderTaxes_Orders_OrderId",
                        column: x => x.OrderId,
                        principalTable: "Orders",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_OrderTaxes_Taxes_TaxId",
                        column: x => x.TaxId,
                        principalTable: "Taxes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_OrderTaxes_OrderId",
                table: "OrderTaxes",
                column: "OrderId");

            migrationBuilder.CreateIndex(
                name: "IX_OrderTaxes_TaxId",
                table: "OrderTaxes",
                column: "TaxId");

            // Reprise des données : la TVA à 19 %, jusqu'ici fixée dans le code, devient une taxe enregistrée,
            // et chaque commande existante la reçoit avec le montant déjà calculé (TTC - HT).
            migrationBuilder.Sql(@"
                EXEC(N'INSERT INTO Taxes (Label, Type, Value, IsActive, CreatedAt)
                VALUES (N''TVA'', N''Percentage'', 19, 1, SYSUTCDATETIME())')");

            migrationBuilder.Sql(@"
                EXEC(N'INSERT INTO OrderTaxes (OrderId, TaxId, Label, Type, Value, Amount)
                SELECT o.Id, t.Id, t.Label, t.Type, t.Value, o.TotalTTC - o.TotalHT
                FROM Orders o CROSS JOIN Taxes t
                WHERE t.Label = N''TVA''')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "OrderTaxes");

            migrationBuilder.DropTable(
                name: "Taxes");
        }
    }
}

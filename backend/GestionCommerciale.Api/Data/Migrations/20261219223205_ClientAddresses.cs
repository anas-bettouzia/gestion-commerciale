using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GestionCommerciale.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class ClientAddresses : Migration
    {
        /// <summary>
        /// Passage d'une adresse par client (colonnes Address_* de Clients) à une liste d'adresses
        /// (table ClientAddresses). Ordre : créer la table, y recopier les adresses existantes,
        /// puis seulement supprimer les anciennes colonnes, pour ne perdre aucune donnée.
        /// </summary>
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ClientAddresses",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ClientId = table.Column<int>(type: "int", nullable: false),
                    Label = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Street = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    City = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    PostalCode = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Country = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClientAddresses", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ClientAddresses_Clients_ClientId",
                        column: x => x.ClientId,
                        principalTable: "Clients",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ClientAddresses_ClientId",
                table: "ClientAddresses",
                column: "ClientId");

            // Reprise des données : l'adresse actuelle de chaque client devient son adresse « Principale ».
            // Les clients sans adresse (tous les champs vides, donc LEN(...) = 0) n'en reçoivent pas.
            // EXEC(...) : dans le script SQL idempotent, la requête n'est compilée que si elle s'exécute
            // (sinon, relancer le script sur une base à jour échouerait : les colonnes Address_* n'existent plus).
            migrationBuilder.Sql(@"
                EXEC(N'INSERT INTO ClientAddresses (ClientId, Label, Street, City, PostalCode, Country)
                SELECT Id, N''Principale'', Address_Street, Address_City, Address_PostalCode, Address_Country
                FROM Clients
                WHERE LEN(Address_Street + Address_City + Address_PostalCode + Address_Country) > 0')");

            migrationBuilder.DropColumn(name: "Address_City", table: "Clients");
            migrationBuilder.DropColumn(name: "Address_Country", table: "Clients");
            migrationBuilder.DropColumn(name: "Address_PostalCode", table: "Clients");
            migrationBuilder.DropColumn(name: "Address_Street", table: "Clients");
        }

        /// <summary>Retour arrière : on remet la première adresse de chaque client dans les colonnes Address_*.</summary>
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(name: "Address_City", table: "Clients", type: "nvarchar(100)", maxLength: 100, nullable: false, defaultValue: "");
            migrationBuilder.AddColumn<string>(name: "Address_Country", table: "Clients", type: "nvarchar(100)", maxLength: 100, nullable: false, defaultValue: "");
            migrationBuilder.AddColumn<string>(name: "Address_PostalCode", table: "Clients", type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValue: "");
            migrationBuilder.AddColumn<string>(name: "Address_Street", table: "Clients", type: "nvarchar(200)", maxLength: 200, nullable: false, defaultValue: "");

            migrationBuilder.Sql(@"
                UPDATE c
                SET Address_Street = a.Street, Address_City = a.City,
                    Address_PostalCode = a.PostalCode, Address_Country = a.Country
                FROM Clients c
                CROSS APPLY (SELECT TOP 1 * FROM ClientAddresses WHERE ClientId = c.Id ORDER BY Id) a");

            migrationBuilder.DropTable(name: "ClientAddresses");
        }
    }
}

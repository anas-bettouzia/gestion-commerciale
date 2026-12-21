# Mini-projet de gestion commerciale

Application web de gestion des **clients**, des **produits** et des **commandes** (avec lignes de commande),
réalisée avec **.NET 8 (ASP.NET Core Web API)**, **Angular 21** et **SQL Server**.

**Vidéo de démonstration (3 min 30) :** [https://youtu.be/nHVovYY7Otw](https://youtu.be/nHVovYY7Otw)

---

## Sommaire

1. [Fonctionnalités](#fonctionnalités)
2. [Prérequis](#prérequis)
3. [Lancer le back-end](#lancer-le-back-end)
4. [Lancer le front-end](#lancer-le-front-end)
5. [Connexion](#connexion)
6. [Configuration (clé JWT, compte de démonstration)](#configuration-clé-jwt-compte-de-démonstration)
7. [Base de données](#base-de-données)
8. [Architecture](#architecture)
9. [API REST](#api-rest)
10. [Règles métier](#règles-métier)
11. [Calcul des totaux et hypothèses](#calcul-des-totaux-et-hypothèses)
12. [Tests](#tests)
13. [Captures d'écran](#captures-décran)

---

## Fonctionnalités

- **Clients** : liste avec recherche, création, modification, suppression, fiche détaillée avec l'historique des commandes ;
  un client a **une ou plusieurs adresses** (siège, livraison, facturation…).
- **Produits** : liste avec recherche, création, modification, suppression, fiche détaillée.
- **Commandes** :
  - création d'une commande en **brouillon** avec plusieurs lignes ;
  - une ou plusieurs **remises** sur la commande, en pourcentage ou en montant fixe ;
  - choix des **taxes** à appliquer (TVA, timbre fiscal…) ;
  - calcul automatique du **total HT**, du **total des remises**, du **total des taxes** et du **total TTC**, refait à
    chaque modification de la commande (à l'écran pendant la saisie, et par le serveur à l'enregistrement) ;
    les cas particuliers sont décrits dans [Calcul des totaux et hypothèses](#calcul-des-totaux-et-hypothèses) ;
  - **validation** de la commande, qui met à jour le stock des produits ;
  - **annulation**, qui restitue le stock si la commande était validée ;
  - liste filtrable par statut (Brouillon / Validée / Annulée) et page de détail.
- **Taxes** : liste, création, modification, suppression. Une taxe a un libellé, un type (**pourcentage** du total HT
  ou **montant fixe** par commande), une valeur et un état (active / inactive) ; seules les taxes actives peuvent être
  appliquées à une commande.
- **Authentification JWT** (bonus) : page de connexion ; routes Angular et endpoints de l'API protégés.
- **Tests unitaires** (bonus) : 31 tests xUnit sur la logique métier des commandes, les remises, les taxes et les adresses des clients.
- Messages de succès et d'erreur (notifications), validation des formulaires côté client **et** côté serveur.
- **Interface** : menu latéral (repliable sur téléphone), icônes Bootstrap Icons, police Inter, boîte de confirmation
  avant les actions sensibles (valider, annuler, supprimer), recherche pendant la saisie.
- **Identité ISI Digital** : logo et couleurs de l'entreprise (bleu marine et vert) dans le menu, sur la page de
  connexion et dans l'onglet du navigateur. Coordonnées et logos réunis dans `frontend/src/app/core/company.ts`.
- **Bon de commande imprimable / PDF** : le bouton **Imprimer** d'une commande produit un document A4 (logo et
  coordonnées de l'entreprise, client, adresse de livraison, lignes, remises, total HT, détail des taxes, total TTC, cadres de signature).
  Un brouillon ou une commande annulée est marqué en filigrane. Dans la fenêtre d'impression, choisir
  « Enregistrer au format PDF » et décocher « En-têtes et pieds de page ».
- Documentation de l'API avec **Swagger**.

## Prérequis

| Outil | Version utilisée | Remarque |
|---|---|---|
| [.NET SDK](https://dotnet.microsoft.com/download) | 8.0 ou plus récent | le projet cible `net8.0` |
| SQL Server | LocalDB 2019+ (installé avec Visual Studio) ou SQL Server Express/Developer | voir la chaîne de connexion ci-dessous |
| [Node.js](https://nodejs.org/) | 20.19+, 22.12+ ou 24+ | requis par Angular 21 |
| Angular CLI | 21 | facultatif : `npx ng` fonctionne sans installation globale |

Vérifier l'installation :

```bash
dotnet --version
sqllocaldb info          # doit lister MSSQLLocalDB
node --version
```

## Lancer le back-end

```bash
cd backend/GestionCommerciale.Api
dotnet run
```

- L'API démarre sur **http://localhost:5000**.
- Swagger est disponible sur **http://localhost:5000/swagger**.
- **La base de données est créée automatiquement** au premier démarrage : les migrations EF Core sont appliquées
  au lancement (`Database.Migrate()` dans `Program.cs`).

### Chaîne de connexion

Elle se trouve dans `backend/GestionCommerciale.Api/appsettings.json` :

```json
"ConnectionStrings": {
  "DefaultConnection": "Server=(localdb)\\MSSQLLocalDB;Database=GestionCommercialeDb;Trusted_Connection=True;MultipleActiveResultSets=true"
}
```

Pour utiliser une autre instance SQL Server, il suffit de modifier `Server=...`, par exemple
`Server=localhost\\SQLEXPRESS;...;TrustServerCertificate=True`.

## Lancer le front-end

Dans un second terminal :

```bash
cd frontend
npm install
npm start            # équivalent de : npx ng serve
```

Ouvrir **http://localhost:4200**.

L'URL de l'API est définie dans `frontend/src/environments/environment.ts` (`http://localhost:5000/api`).

## Connexion

| Identifiant | Mot de passe |
|---|---|
| `admin` | `Admin@123` |

L'utilisateur de démonstration est défini dans `appsettings.json` (section `DemoUser`).
Dans Swagger : appeler `POST /api/auth/login`, copier le `token` puis cliquer sur **Authorize**.

## Configuration (clé JWT, compte de démonstration)

Pour que le projet démarre sans aucune étape en plus, `appsettings.json` contient des **valeurs de développement** :

| Clé | Valeur fournie | Rôle |
|---|---|---|
| `Jwt:SecretKey` | `CHANGE-ME-dev-only-secret-key-at-least-32-characters` | signe les jetons JWT (HMAC-SHA256) |
| `DemoUser:Username` / `DemoUser:Password` | `admin` / `Admin@123` | compte de connexion de démonstration |
| `ConnectionStrings:DefaultConnection` | LocalDB | base de données |
| `Cors:AllowedOrigins` | `http://localhost:4200` | origine autorisée à appeler l'API |

Ces valeurs **ne servent qu'en local**. La clé porte volontairement le nom `CHANGE-ME` : quiconque la connaît peut
fabriquer un jeton valide, elle ne doit donc jamais être utilisée sur un vrai serveur.

**Comment les remplacer sans modifier le code.** ASP.NET Core lit la configuration dans cet ordre, la dernière source
gagne : `appsettings.json` → `appsettings.{Environnement}.json` → *user-secrets* (en Development) → **variables
d'environnement**. Dans une variable d'environnement, le `:` s'écrit `__` (deux tirets bas).

```powershell
# PowerShell, avant dotnet run (ou dans la configuration du serveur / du conteneur)
$env:Jwt__SecretKey = "une-cle-aleatoire-d-au-moins-32-caracteres"
$env:DemoUser__Password = "UnAutreMotDePasse!"
$env:ConnectionStrings__DefaultConnection = "Server=...;Database=GestionCommercialeDb;..."
$env:Cors__AllowedOrigins__0 = "https://mon-domaine.tn"
dotnet run
```

Autre possibilité sur un poste de développeur : les *user-secrets*, stockés hors du dépôt Git.

```bash
cd backend/GestionCommerciale.Api
dotnet user-secrets init
dotnet user-secrets set "Jwt:SecretKey" "une-cle-aleatoire-d-au-moins-32-caracteres"
```

La clé doit faire **au moins 32 caractères** (256 bits) : c'est le minimum exigé pour l'algorithme HS256, sinon la
création du jeton échoue.

## Base de données

Tables : `Clients`, `ClientAddresses`, `Products`, `Orders`, `OrderLines`, `OrderDiscounts`, `Taxes`, `OrderTaxes`
(+ `__EFMigrationsHistory`).

Deux façons de créer la base :

1. **Automatique** (recommandé) : lancer l'API, les migrations sont appliquées au démarrage.
2. **Script SQL** : exécuter `database/create_database.sql` dans SSMS ou Azure Data Studio sur une base vide
   nommée `GestionCommercialeDb`. Le script est idempotent (généré avec `dotnet ef migrations script --idempotent`).

Les migrations EF Core se trouvent dans `backend/GestionCommerciale.Api/Data/Migrations`.

Pour repartir d'une base vide :

```bash
cd backend/GestionCommerciale.Api
dotnet tool install --global dotnet-ef --version 8.0.11   # une seule fois
dotnet ef database drop -f
dotnet run
```

### Schéma

```
Clients (Id, LastName, FirstNameOrCompany, Email, Phone, CreatedAt)
   1 ──── * ClientAddresses (Id, ClientId, Label, Street, City, PostalCode, Country)
   1 ──── * Orders (Id, Number, ClientId, OrderDate, Status, TotalHT, TotalDiscounts, TotalTaxes, TotalTTC)
                1 ──── * OrderLines (Id, OrderId, ProductId, Quantity, UnitPrice, LineTotal)
                                         * ──── 1 Products (Id, Reference, Name, Description,
                                                            UnitPriceHT, StockQuantity, CreatedAt)
                1 ──── * OrderDiscounts (Id, OrderId, Label, Type, Value, Amount)
                1 ──── * OrderTaxes (Id, OrderId, TaxId, Label, Type, Value, Amount)
                                         * ──── 1 Taxes (Id, Label, Type, Value, IsActive, CreatedAt)
```

- `Products.Reference` est unique.
- Les montants sont en `decimal(18,3)` (millimes).
- `Orders.Status` est stocké en texte (`Draft`, `Validated`, `Cancelled`).
- Suppression d'une commande → ses lignes sont supprimées (cascade). Un client ou un produit utilisé dans une commande
  ne peut pas être supprimé (`Restrict`).
- Un client a une ou plusieurs adresses (libellé, rue, code postal, ville, pays) dans la table `ClientAddresses`
  (type possédé EF Core, `OwnsMany`) : elles sont supprimées avec le client (cascade).
- `OrderDiscounts` contient les remises saisies sur une commande : elles sont supprimées avec la commande (cascade).
- `Orders.TotalHT` est le total **après remises** : c'est la base de calcul des taxes. `TotalDiscounts` et `TotalTaxes`
  sont enregistrés avec la commande ; la migration `OrderTotals` les remplit pour les commandes existantes.
- `OrderTaxes` garde une **copie** de chaque taxe appliquée (libellé, type, valeur) et son montant : modifier une taxe
  ne change pas les commandes déjà enregistrées. Une taxe utilisée dans une commande ne peut pas être supprimée
  (`Restrict`) : on la désactive. La migration `OrderTaxes` crée la taxe `TVA` (19 %) et l'applique aux commandes
  existantes, avec le montant déjà calculé.

## Architecture

```
GestionCommerciale/
├── backend/
│   ├── GestionCommerciale.Api/
│   │   ├── Controllers/     # endpoints REST (aucune logique métier)
│   │   ├── Services/        # logique métier + règles de gestion (interfaces + implémentations)
│   │   ├── Data/            # AppDbContext (EF Core) + migrations
│   │   ├── Entities/        # Client, Address, Product, Order, OrderLine, OrderDiscount, Tax, OrderTax…
│   │   ├── Dtos/            # objets échangés avec le front, avec validations (DataAnnotations)
│   │   ├── Mappings/        # conversion entité → DTO
│   │   ├── Exceptions/      # NotFound (404), BusinessRule (400), Conflict (409)
│   │   ├── Middleware/      # gestion centralisée des erreurs → réponses ProblemDetails
│   │   ├── Settings/        # options JWT et utilisateur de démo
│   │   └── Program.cs       # configuration : DI, EF Core, JWT, CORS, Swagger
│   └── GestionCommerciale.Tests/   # tests unitaires xUnit (EF Core InMemory)
├── frontend/src/
│   ├── styles.css       # thème de l'interface (couleurs, menu, boutons, formulaires, tableaux…)
│   └── app/
│       ├── core/        # modèles, services HTTP, intercepteurs, guard, auth, notifications, confirmation
│       ├── shared/      # composants réutilisables : menu latéral, badges (statut, stock), avatar,
│       │                #   notifications, boîte de confirmation
│       └── features/    # pages : auth, clients, products, orders
├── database/create_database.sql
└── docs/screenshots/
```

**Flux d'une requête :** composant Angular → service Angular (`HttpClient`) → intercepteur (ajout du token JWT)
→ contrôleur ASP.NET Core → service métier → `AppDbContext` (EF Core) → SQL Server.
En cas d'erreur, le service lève une exception métier ; le middleware la transforme en réponse HTTP
(400/404/409) au format ProblemDetails, et l'intercepteur Angular affiche le message à l'utilisateur.

## API REST

Tous les endpoints (sauf la connexion) exigent l'en-tête `Authorization: Bearer <token>`.

| Méthode | Route | Description |
|---|---|---|
| POST | `/api/auth/login` | Connexion, renvoie un token JWT |
| GET | `/api/clients?search=` | Liste des clients (recherche optionnelle) |
| GET | `/api/clients/{id}` | Détail d'un client avec ses commandes |
| POST | `/api/clients` | Créer un client |
| PUT | `/api/clients/{id}` | Modifier un client |
| DELETE | `/api/clients/{id}` | Supprimer un client (refusé s'il a des commandes) |
| GET | `/api/products?search=` | Liste des produits |
| GET | `/api/products/{id}` | Détail d'un produit |
| POST | `/api/products` | Créer un produit |
| PUT | `/api/products/{id}` | Modifier un produit |
| DELETE | `/api/products/{id}` | Supprimer un produit (refusé s'il est utilisé dans une commande) |
| GET | `/api/orders?status=` | Liste des commandes (filtre `Draft`, `Validated`, `Cancelled`) |
| GET | `/api/orders/{id}` | Détail d'une commande avec ses lignes |
| POST | `/api/orders` | Créer une commande (brouillon) |
| PUT | `/api/orders/{id}` | Modifier une commande en brouillon |
| DELETE | `/api/orders/{id}` | Supprimer une commande (refusé si validée) |
| POST | `/api/orders/{id}/validate` | Valider la commande et mettre à jour le stock |
| POST | `/api/orders/{id}/cancel` | Annuler la commande (stock restitué si elle était validée) |
| GET | `/api/taxes` | Liste des taxes |
| GET | `/api/taxes/{id}` | Détail d'une taxe |
| POST | `/api/taxes` | Créer une taxe |
| PUT | `/api/taxes/{id}` | Modifier une taxe (y compris l'activer ou la désactiver) |
| DELETE | `/api/taxes/{id}` | Supprimer une taxe (refusé si elle est utilisée dans une commande) |

Exemple de création de commande :

```json
POST /api/orders
{
  "clientId": 1,
  "orderDate": "2026-12-18",
  "lines": [
    { "productId": 1, "quantity": 2 },
    { "productId": 2, "quantity": 3 }
  ],
  "discounts": [
    { "label": "Remise fidélité", "type": "Percentage", "value": 10 }
  ],
  "taxIds": [1, 2]
}
```

Le prix unitaire, le montant des remises et des taxes, et les totaux ne sont **pas** envoyés par le client : le serveur les calcule à
partir du prix du produit et des taxes en base, ce qui évite toute manipulation des montants.

Codes de réponse : `200/201/204` succès, `400` validation ou règle métier, `401` non authentifié,
`404` ressource introuvable, `409` conflit (suppression impossible, référence déjà utilisée).

## Règles métier

| Règle | Où elle est appliquée |
|---|---|
| Total ligne = quantité × prix unitaire | `Services/OrderCalculator.cs` (`LineTotal`) |
| Total remises = somme des remises ; Total HT = somme des lignes − total remises ; Total taxes = somme des taxes ; Total TTC = HT + total taxes | `Services/OrderCalculator.cs` (`Recalculate`), appelé à chaque création et modification |
| Remise en pourcentage = total des lignes × taux ; taxe en pourcentage = total HT × taux ; un montant fixe compte une fois par commande | `Services/OrderCalculator.cs` (`Amount`) |
| Recalcul à l'écran à chaque saisie (lignes, quantités, remises, taxes cochées), avec le même ordre de calcul | `calculateOrderTotals` (`order.model.ts`) + `computed` du formulaire Angular |
| La valeur d'une remise ou d'une taxe est supérieure à zéro ; un pourcentage ne dépasse pas 100 % | `OrderCalculator.EnsureValidValue` (appelé par `OrderService` et `TaxService`) + DTO (`[Range]`) + formulaires Angular |
| Le total des remises ne dépasse pas le total des lignes | `OrderService.EnsureDiscountsDoNotExceedLines` + formulaire Angular |
| Seules les taxes actives peuvent être appliquées | `OrderService.BuildTaxesAsync` + formulaire Angular |
| Pas de commande sans client | `OrderSaveDto` (`[Range(1, …)]`) + `OrderService.EnsureClientExistsAsync` + formulaire Angular |
| Pas de quantité ≤ 0 | `OrderLineSaveDto` (`[Range(1, …)]`) + `OrderService.BuildLinesAsync` + formulaire Angular |
| Pas de quantité supérieure au stock | `OrderService.EnsureEnoughStock`, à la création, à la modification **et** à la validation |
| Mise à jour du stock à la validation | `OrderService.ValidateAsync` |
| Le prix de la ligne est figé au moment de la commande | `OrderLine.UnitPrice` copié depuis `Product.UnitPriceHT` |
| Les taxes sont figées au moment de la commande | `OrderTax` copié depuis `Tax` |
| Un client a au moins une adresse | `ClientSaveDto` (`[MinLength(1)]`) + `ClientService.EnsureHasAddress` + formulaire Angular |

Règles complémentaires :

- Le numéro de commande est généré automatiquement : `CMD-<année>-<Id sur 5 chiffres>` (ex. `CMD-2026-00001`).
- Si le même produit est ajouté deux fois dans une commande, les quantités sont additionnées
  (et le stock est vérifié sur le total).
- Seule une commande **brouillon** peut être modifiée ou validée.
- Une commande **validée** ne peut pas être supprimée : il faut d'abord l'annuler (le stock est alors restitué).
- Dans l'interface, les boutons Modifier et Supprimer restent visibles mais **grisés** quand l'action n'est pas
  permise, avec l'explication au survol (et sous le bouton sur la fiche de la commande).

## Calcul des totaux et hypothèses

Le calcul est fait par `OrderCalculator.Recalculate` à chaque création et à chaque modification d'une commande,
toujours dans cet ordre :

1. **Lignes** : total ligne = quantité × prix unitaire HT ; total des lignes = somme des lignes.
2. **Remises** : chaque remise est calculée sur le total des lignes ; total remises = somme des remises.
3. **Total HT** = total des lignes − total remises.
4. **Taxes** : chaque taxe est calculée sur le total HT (après remises) ; total taxes = somme des taxes.
5. **Total TTC** = total HT + total taxes.

Exemple : lignes 1 000 TND, remises 10 % et 50 TND, TVA 19 % et timbre fiscal 1 TND
→ remises 100 + 50 = 150 ; HT 850 ; taxes 161,5 + 1 = 162,5 ; **TTC 1 012,5 TND**.

Hypothèses retenues pour les cas particuliers :

| Cas | Hypothèse retenue |
|---|---|
| Plusieurs taxes en même temps | Toutes les taxes cochées sont calculées sur le même total HT, puis additionnées : une taxe n'est jamais calculée sur une autre taxe. Une même taxe envoyée deux fois n'est comptée qu'une fois. |
| Plusieurs remises cumulées | Les remises s'additionnent et sont toutes calculées sur le total des lignes, sans cascade : 10 % + 5 % = 15 % du total des lignes (et non 14,5 %). |
| Aucune taxe | Autorisé (client exonéré, export…) : total taxes = 0 et TTC = HT. Le formulaire l'indique. |
| Aucune remise | Total remises = 0 et total HT = total des lignes. |
| Remises supérieures au montant HT | Refusées (erreur 400) : le total des remises ne peut pas dépasser le total des lignes, sinon le HT serait négatif. Une remise égale au total des lignes est acceptée (commande offerte, HT = 0). Le formulaire affiche l'erreur dès la saisie. |
| Commande à 0 HT | Les taxes en pourcentage valent 0 ; une taxe à montant fixe (timbre fiscal) reste due. |
| Valeur négative ou nulle | Refusée pour une remise comme pour une taxe. Une valeur à 0 n'a aucun effet : il suffit de ne pas appliquer la remise ou de désactiver la taxe. |
| Pourcentage incohérent | Un pourcentage supérieur à 100 % est refusé, pour une remise comme pour une taxe. Des remises en pourcentage dont la somme dépasse 100 % sont refusées par la règle du total des remises. |
| Montant fixe | Compté une seule fois par commande, quel que soit le nombre de lignes. |
| Arrondi | Chaque montant de remise et de taxe est arrondi au millime (3 décimales) avant d'être additionné. |
| Taxe modifiée ou désactivée | Les commandes déjà enregistrées gardent leur copie de la taxe (libellé, type, valeur, montant). Une taxe inactive n'est plus proposée dans le formulaire et le serveur refuse de l'appliquer, y compris à la modification d'un brouillon. |

Le serveur fait tous ces contrôles et reste la référence ; les formulaires Angular refont les mêmes contrôles pour
afficher l'erreur avant l'envoi.

## Tests

```bash
cd backend
dotnet test
```

31 tests unitaires avec une base EF Core en mémoire :

- `OrderServiceTests.cs` (23) : calcul des quatre totaux, totaux recalculés à la modification, remises appliquées
  avant les taxes, remises en pourcentage cumulées sans cascade, remise égale au total des lignes (seule la taxe fixe
  reste due), remises supérieures au total refusées, valeur de remise négative, nulle ou au-dessus de 100 % refusée,
  plusieurs taxes en pourcentage et à montant fixe, même taxe envoyée deux fois, commande sans taxe ni remise,
  taxe inactive refusée,
  commande sans client, quantité nulle ou négative, dépassement du stock (y compris avec des lignes en double), mise à
  jour du stock à la validation, stock modifié entre la création et la validation, interdiction de modifier ou de
  supprimer une commande validée, restitution du stock à l'annulation ;
- `TaxServiceTests.cs` (5) : valeur négative ou nulle refusée, taux supérieur à 100 % refusé, suppression d'une taxe
  utilisée refusée ;
- `ClientServiceTests.cs` (3) : client sans adresse refusé, plusieurs adresses enregistrées dans l'ordre,
  liste d'adresses remplacée à la modification.

Les tests automatisés portent sur le **back-end**, là où se trouvent les règles métier (stock, statuts, totaux,
remises, taxes, adresses). Le front-end a été vérifié dans le navigateur sur le scénario complet (connexion, clients, produits,
commandes, validation, annulation).

## Captures d'écran

**Connexion**

![Connexion](docs/screenshots/01-login.png)

**Liste des clients**

![Clients](docs/screenshots/10-clients.png)

**Formulaire client : plusieurs adresses, validation des champs**

![Formulaire client](docs/screenshots/02-client-form.png)

**Liste des produits**

![Produits](docs/screenshots/03-products.png)

**Nouvelle commande : plusieurs produits, totaux calculés automatiquement**

![Nouvelle commande](docs/screenshots/04-order-form.png)

**Contrôle du stock dans le formulaire : 12 places de formation demandées, 10 disponibles**

![Stock insuffisant](docs/screenshots/04b-order-stock-error.png)

**Détail d'une commande en brouillon**

![Commande brouillon](docs/screenshots/05-order-detail-draft.png)

**Commande validée**

![Commande validée](docs/screenshots/06-order-validated.png)

**Stock mis à jour après validation (recherche « sage ») : Sage 100 Paie & RH passe de 10 à 9, Formation Sage 100 Paie de 10 à 8**

![Stock après validation](docs/screenshots/07-products-after-validation.png)

**Liste des commandes**

![Liste des commandes](docs/screenshots/08-orders-list.png)

**Fiche client avec ses commandes**

![Fiche client](docs/screenshots/09-client-detail.png)

**Confirmation avant une action sensible**

![Confirmation](docs/screenshots/11-confirm-dialog.png)

**Bon de commande imprimé (PDF)**

![Bon de commande](docs/screenshots/12-bon-de-commande.png)

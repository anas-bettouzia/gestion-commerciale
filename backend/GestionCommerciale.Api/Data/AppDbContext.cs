using GestionCommerciale.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace GestionCommerciale.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<Client> Clients => Set<Client>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderLine> OrderLines => Set<OrderLine>();
    public DbSet<Tax> Taxes => Set<Tax>();
    public DbSet<OrderTax> OrderTaxes => Set<OrderTax>();
    public DbSet<OrderDiscount> OrderDiscounts => Set<OrderDiscount>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        ConfigureClient(modelBuilder);
        ConfigureProduct(modelBuilder);
        ConfigureOrder(modelBuilder);
        ConfigureOrderLine(modelBuilder);
        ConfigureTax(modelBuilder);
        ConfigureOrderTax(modelBuilder);
        ConfigureOrderDiscount(modelBuilder);
    }

    private static void ConfigureClient(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Client>(entity =>
        {
            entity.ToTable("Clients");
            entity.Property(c => c.LastName).HasMaxLength(100).IsRequired();
            entity.Property(c => c.FirstNameOrCompany).HasMaxLength(150).IsRequired();
            entity.Property(c => c.Email).HasMaxLength(150).IsRequired();
            entity.Property(c => c.Phone).HasMaxLength(30).IsRequired();

            entity.OwnsMany(c => c.Addresses, address =>
            {
                address.ToTable("ClientAddresses");
                address.WithOwner().HasForeignKey(a => a.ClientId);
                address.HasKey(a => a.Id);
                address.Property(a => a.Label).HasMaxLength(50).IsRequired();
                address.Property(a => a.Street).HasMaxLength(200).IsRequired();
                address.Property(a => a.City).HasMaxLength(100).IsRequired();
                address.Property(a => a.PostalCode).HasMaxLength(20);
                address.Property(a => a.Country).HasMaxLength(100).IsRequired();
            });
        });
    }

    private static void ConfigureProduct(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Product>(entity =>
        {
            entity.ToTable("Products");
            entity.Property(p => p.Reference).HasMaxLength(50).IsRequired();
            entity.HasIndex(p => p.Reference).IsUnique();
            entity.Property(p => p.Name).HasMaxLength(150).IsRequired();
            entity.Property(p => p.Description).HasMaxLength(1000);
            entity.Property(p => p.UnitPriceHT).HasPrecision(18, 3);
        });
    }

    private static void ConfigureOrder(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Order>(entity =>
        {
            entity.ToTable("Orders");
            entity.Property(o => o.Number).HasMaxLength(30);
            entity.HasIndex(o => o.Number);
            entity.Property(o => o.TotalHT).HasPrecision(18, 3);
            entity.Property(o => o.TotalDiscounts).HasPrecision(18, 3);
            entity.Property(o => o.TotalTaxes).HasPrecision(18, 3);
            entity.Property(o => o.TotalTTC).HasPrecision(18, 3);

            entity.Property(o => o.Status).HasConversion<string>().HasMaxLength(20);

            entity.HasOne(o => o.Client)
                  .WithMany(c => c.Orders)
                  .HasForeignKey(o => o.ClientId)
                  .OnDelete(DeleteBehavior.Restrict);
        });
    }

    private static void ConfigureOrderLine(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<OrderLine>(entity =>
        {
            entity.ToTable("OrderLines");
            entity.Property(l => l.UnitPrice).HasPrecision(18, 3);
            entity.Property(l => l.LineTotal).HasPrecision(18, 3);

            entity.HasOne(l => l.Order)
                  .WithMany(o => o.Lines)
                  .HasForeignKey(l => l.OrderId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(l => l.Product)
                  .WithMany(p => p.OrderLines)
                  .HasForeignKey(l => l.ProductId)
                  .OnDelete(DeleteBehavior.Restrict);
        });
    }

    private static void ConfigureTax(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Tax>(entity =>
        {
            entity.ToTable("Taxes");
            entity.Property(t => t.Label).HasMaxLength(100).IsRequired();
            entity.Property(t => t.Type).HasConversion<string>().HasMaxLength(20);
            entity.Property(t => t.Value).HasPrecision(18, 3);
        });
    }

    private static void ConfigureOrderTax(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<OrderTax>(entity =>
        {
            entity.ToTable("OrderTaxes");
            entity.Property(t => t.Label).HasMaxLength(100).IsRequired();
            entity.Property(t => t.Type).HasConversion<string>().HasMaxLength(20);
            entity.Property(t => t.Value).HasPrecision(18, 3);
            entity.Property(t => t.Amount).HasPrecision(18, 3);

            entity.HasOne(t => t.Order)
                  .WithMany(o => o.Taxes)
                  .HasForeignKey(t => t.OrderId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(t => t.Tax)
                  .WithMany()
                  .HasForeignKey(t => t.TaxId)
                  .OnDelete(DeleteBehavior.Restrict);
        });
    }

    private static void ConfigureOrderDiscount(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<OrderDiscount>(entity =>
        {
            entity.ToTable("OrderDiscounts");
            entity.Property(d => d.Label).HasMaxLength(100).IsRequired();
            entity.Property(d => d.Type).HasConversion<string>().HasMaxLength(20);
            entity.Property(d => d.Value).HasPrecision(18, 3);
            entity.Property(d => d.Amount).HasPrecision(18, 3);

            entity.HasOne(d => d.Order)
                  .WithMany(o => o.Discounts)
                  .HasForeignKey(d => d.OrderId)
                  .OnDelete(DeleteBehavior.Cascade);
        });
    }
}

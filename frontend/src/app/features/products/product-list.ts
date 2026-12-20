import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models/product.model';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotificationService } from '../../core/services/notification.service';
import { ProductService } from '../../core/services/product.service';
import { ignoreHandledError } from '../../core/interceptors/error.interceptor';
import { StockBadge } from '../../shared/stock-badge';

@Component({
  selector: 'app-product-list',
  imports: [RouterLink, FormsModule, DecimalPipe, StockBadge],
  template: `
    <header class="page-header">
      <div>
        <h1 class="page-title">Produits</h1>
        <p class="page-subtitle">Votre catalogue : prix de vente HT et quantités en stock.</p>
      </div>
      <div class="page-actions">
        <a class="btn btn-primary" routerLink="/products/new"><i class="bi bi-plus-lg"></i> Nouveau produit</a>
      </div>
    </header>

    <section class="card card-table">
      <form class="toolbar" role="search" (ngSubmit)="load()">
        <div class="input-icon has-action search-box">
          <i class="bi bi-search"></i>
          <input class="form-control" name="search" placeholder="Rechercher par référence ou nom"
                 aria-label="Rechercher un produit" autocomplete="off"
                 [ngModel]="search()" (ngModelChange)="onSearch($event)" />
          @if (search()) {
            <button type="button" class="input-icon-action" aria-label="Effacer la recherche" (click)="clearSearch()">
              <i class="bi bi-x-lg"></i>
            </button>
          }
        </div>
        @if (!loading() && products().length > 0) {
          <span class="text-muted small">
            {{ products().length }} {{ search() ? 'résultat' : 'produit' }}{{ products().length > 1 ? 's' : '' }}
          </span>
        }
      </form>

      @if (loading()) {
        <div class="loading-state"><span class="spinner-border spinner-border-sm text-primary"></span> Chargement…</div>
      } @else if (products().length === 0) {
        <div class="empty-state">
          @if (search()) {
            <div class="empty-state-icon"><i class="bi bi-search"></i></div>
            <h2 class="empty-state-title">Aucun résultat</h2>
            <p class="empty-state-text">Aucun produit ne correspond à « {{ search() }} ».</p>
            <button type="button" class="btn btn-white" (click)="clearSearch()">Effacer la recherche</button>
          } @else {
            <div class="empty-state-icon"><i class="bi bi-box-seam"></i></div>
            <h2 class="empty-state-title">Aucun produit pour le moment</h2>
            <p class="empty-state-text">Ajoutez les produits de votre catalogue pour pouvoir les commander.</p>
            <a class="btn btn-primary" routerLink="/products/new"><i class="bi bi-plus-lg"></i> Nouveau produit</a>
          }
        </div>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle">
            <thead>
              <tr>
                <th>Produit</th><th>Référence</th><th class="text-end">Prix unitaire HT</th>
                <th class="text-end">Stock</th><th>Disponibilité</th><th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (product of products(); track product.id) {
                <tr>
                  <td>
                    <a class="entity" [routerLink]="['/products', product.id]">
                      <span class="thumb"><i class="bi bi-box-seam"></i></span>
                      <span class="entity-text">
                        <span class="entity-name text-truncate">{{ product.name }}</span>
                        @if (product.description) {
                          <span class="entity-meta text-truncate">{{ product.description }}</span>
                        }
                      </span>
                    </a>
                  </td>
                  <td><span class="ref-code">{{ product.reference }}</span></td>
                  <td class="text-end text-nowrap">{{ product.unitPriceHT | number: '1.3-3' }} <span class="currency">TND</span></td>
                  <td class="text-end fw-semibold">{{ product.stockQuantity }}</td>
                  <td><app-stock-badge [quantity]="product.stockQuantity" /></td>
                  <td class="text-end text-nowrap">
                    <a class="btn btn-icon" [routerLink]="['/products', product.id]" title="Voir la fiche" aria-label="Voir la fiche">
                      <i class="bi bi-eye"></i>
                    </a>
                    <a class="btn btn-icon" [routerLink]="['/products', product.id, 'edit']" title="Modifier" aria-label="Modifier">
                      <i class="bi bi-pencil"></i>
                    </a>
                    <button type="button" class="btn btn-icon btn-icon-danger" title="Supprimer" aria-label="Supprimer"
                            (click)="delete(product)">
                      <i class="bi bi-trash3"></i>
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
})
export class ProductList implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly notifications = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly search = signal('');
  private searchTimer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    clearTimeout(this.searchTimer);
    this.productService.getAll(this.search()).subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onSearch(value: string): void {
    this.search.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.load(), 300);
  }

  clearSearch(): void {
    this.search.set('');
    this.load();
  }

  async delete(product: Product): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Supprimer le produit',
      message: `Le produit « ${product.name} » sera supprimé définitivement.`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!confirmed) {
      return;
    }
    this.productService.delete(product.id).pipe(ignoreHandledError()).subscribe(() => {
      this.notifications.success('Produit supprimé.');
      this.products.update((list) => list.filter((p) => p.id !== product.id));
    });
  }
}

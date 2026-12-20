import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { VAT_RATE } from '../../core/models/order.model';
import { Product } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';
import { StockBadge } from '../../shared/stock-badge';
import { ignoreHandledError } from '../../core/interceptors/error.interceptor';

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink, DatePipe, DecimalPipe, StockBadge],
  template: `
    @if (product(); as p) {
      <a class="page-back" routerLink="/products"><i class="bi bi-arrow-left"></i> Produits</a>
      <header class="page-header">
        <div class="d-flex align-items-center gap-3">
          <span class="thumb thumb-lg"><i class="bi bi-box-seam"></i></span>
          <div>
            <h1 class="page-title">{{ p.name }}</h1>
            <p class="page-subtitle">Référence <span class="ref-code">{{ p.reference }}</span></p>
          </div>
        </div>
        <div class="page-actions">
          <a class="btn btn-white" [routerLink]="['/products', p.id, 'edit']"><i class="bi bi-pencil"></i> Modifier</a>
        </div>
      </header>

      <div class="row g-4">
        <div class="col-lg-8">
          <section class="card h-100">
            <div class="card-header"><h2 class="card-title">Description</h2></div>
            <div class="card-body">
              @if (p.description) {
                <p class="mb-4" style="white-space: pre-line">{{ p.description }}</p>
              } @else {
                <p class="text-muted mb-4">Aucune description.</p>
              }
              <dl class="detail-list">
                <div><dt>Créé le</dt><dd>{{ p.createdAt | date: "dd/MM/yyyy 'à' HH:mm" }}</dd></div>
              </dl>
            </div>
          </section>
        </div>

        <div class="col-lg-4">
          <section class="card h-100">
            <div class="card-header"><h2 class="card-title">Prix et stock</h2></div>
            <div class="card-body">
              <dl class="detail-list">
                <div>
                  <dt>Prix unitaire HT</dt>
                  <dd class="stat-value">{{ p.unitPriceHT | number: '1.3-3' }} <small>TND</small></dd>
                </div>
                <div>
                  <dt>Prix TTC (TVA {{ vatRate * 100 }} %)</dt>
                  <dd class="fw-semibold">{{ p.unitPriceHT * (1 + vatRate) | number: '1.3-3' }} TND</dd>
                </div>
                <div>
                  <dt>Quantité en stock</dt>
                  <dd class="d-flex align-items-center gap-2">
                    <span class="fw-semibold">{{ p.stockQuantity }} {{ p.stockQuantity > 1 ? 'unités' : 'unité' }}</span>
                    <app-stock-badge [quantity]="p.stockQuantity" />
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        </div>
      </div>
    } @else {
      <div class="loading-state"><span class="spinner-border spinner-border-sm text-primary"></span> Chargement…</div>
    }
  `,
})
export class ProductDetail implements OnInit {
  readonly id = input.required<string>();

  private readonly productService = inject(ProductService);
  protected readonly vatRate = VAT_RATE;
  protected readonly product = signal<Product | null>(null);

  ngOnInit(): void {
    this.productService.getById(Number(this.id())).pipe(ignoreHandledError()).subscribe((product) => this.product.set(product));
  }
}

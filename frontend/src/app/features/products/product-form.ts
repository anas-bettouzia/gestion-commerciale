import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { VAT_RATE } from '../../core/models/order.model';
import { NotificationService } from '../../core/services/notification.service';
import { ProductService } from '../../core/services/product.service';
import { ignoreHandledError } from '../../core/interceptors/error.interceptor';

@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule, RouterLink, DecimalPipe],
  template: `
    <a class="page-back" routerLink="/products"><i class="bi bi-arrow-left"></i> Produits</a>
    <header class="page-header">
      <div>
        <h1 class="page-title">{{ isEdit() ? 'Modifier le produit' : 'Nouveau produit' }}</h1>
        <p class="page-subtitle">Les champs marqués d'un <span class="required">*</span> sont obligatoires.</p>
      </div>
    </header>

    <form class="form-page" [formGroup]="form" (ngSubmit)="save()" novalidate>
      <section class="card mb-4">
        <div class="card-header">
          <div>
            <h2 class="card-title"><i class="bi bi-box-seam"></i> Informations générales</h2>
            <p class="card-description">La référence est unique : deux produits ne peuvent pas avoir la même.</p>
          </div>
        </div>
        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-4">
              <label class="form-label" for="reference">Référence <span class="required">*</span></label>
              <input id="reference" class="form-control" formControlName="reference" placeholder="PRD-001"
                     [class.is-invalid]="invalid('reference')" />
              <div class="invalid-feedback">La référence est obligatoire.</div>
            </div>
            <div class="col-md-8">
              <label class="form-label" for="name">Nom du produit <span class="required">*</span></label>
              <input id="name" class="form-control" formControlName="name" [class.is-invalid]="invalid('name')" />
              <div class="invalid-feedback">Le nom est obligatoire.</div>
            </div>
            <div class="col-12">
              <label class="form-label" for="description">Description</label>
              <textarea id="description" class="form-control" rows="3" formControlName="description"
                        placeholder="Caractéristiques, couleur, garantie…"></textarea>
            </div>
          </div>
        </div>
      </section>

      <section class="card mb-4">
        <div class="card-header">
          <div>
            <h2 class="card-title"><i class="bi bi-tag"></i> Prix et stock</h2>
            <p class="card-description">Le prix est saisi hors taxes ; la TVA ({{ vatRate * 100 }} %) est ajoutée sur les commandes.</p>
          </div>
        </div>
        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label" for="unitPriceHT">Prix unitaire HT <span class="required">*</span></label>
              <div class="input-group has-validation">
                <input id="unitPriceHT" type="number" step="0.001" min="0" class="form-control" formControlName="unitPriceHT"
                       [class.is-invalid]="invalid('unitPriceHT')" />
                <span class="input-group-text">TND</span>
                <div class="invalid-feedback">Le prix doit être positif.</div>
              </div>
              @if (!invalid('unitPriceHT')) {
                <div class="form-text">Soit {{ priceTTC() | number: '1.3-3' }} TND TTC.</div>
              }
            </div>
            <div class="col-md-6">
              <label class="form-label" for="stockQuantity">Quantité en stock <span class="required">*</span></label>
              <div class="input-group has-validation">
                <input id="stockQuantity" type="number" step="1" min="0" class="form-control" formControlName="stockQuantity"
                       [class.is-invalid]="invalid('stockQuantity')" />
                <span class="input-group-text">unités</span>
                <div class="invalid-feedback">Le stock doit être un entier positif.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div class="form-actions">
        <a class="btn btn-white" routerLink="/products">Annuler</a>
        <button class="btn btn-primary" type="submit" [disabled]="saving()">
          @if (saving()) {
            <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
          } @else {
            <i class="bi bi-check2"></i>
          }
          Enregistrer
        </button>
      </div>
    </form>
  `,
})
export class ProductForm implements OnInit {
  readonly id = input<string>();

  private readonly productService = inject(ProductService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly vatRate = VAT_RATE;
  protected readonly saving = signal(false);
  protected readonly isEdit = signal(false);

  protected readonly form = this.fb.group({
    reference: ['', [Validators.required, Validators.maxLength(50)]],
    name: ['', [Validators.required, Validators.maxLength(150)]],
    description: [''],
    unitPriceHT: [0, [Validators.required, Validators.min(0)]],
    stockQuantity: [0, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
  });

  ngOnInit(): void {
    const id = Number(this.id());
    if (id) {
      this.isEdit.set(true);
      this.productService.getById(id).pipe(ignoreHandledError()).subscribe((product) =>
        this.form.patchValue({ ...product, description: product.description ?? '' }),
      );
    }
  }

  invalid(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.invalid && control.touched;
  }

  priceTTC(): number {
    return (Number(this.form.controls.unitPriceHT.value) || 0) * (1 + VAT_RATE);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const product = this.form.getRawValue();
    const request = this.isEdit()
      ? this.productService.update(Number(this.id()), product)
      : this.productService.create(product);

    request.subscribe({
      next: () => {
        this.notifications.success(this.isEdit() ? 'Produit modifié.' : 'Produit créé.');
        this.router.navigate(['/products']);
      },
      error: () => this.saving.set(false),
    });
  }
}

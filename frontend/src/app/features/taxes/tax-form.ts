import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AmountType } from '../../core/models/amount.model';
import { NotificationService } from '../../core/services/notification.service';
import { TaxService } from '../../core/services/tax.service';
import { ignoreHandledError } from '../../core/interceptors/error.interceptor';

@Component({
  selector: 'app-tax-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <a class="page-back" routerLink="/taxes"><i class="bi bi-arrow-left"></i> Taxes</a>
    <header class="page-header">
      <div>
        <h1 class="page-title">{{ isEdit() ? 'Modifier la taxe' : 'Nouvelle taxe' }}</h1>
        <p class="page-subtitle">Les champs marqués d'un <span class="required">*</span> sont obligatoires.</p>
      </div>
    </header>

    <form class="form-page" [formGroup]="form" (ngSubmit)="save()" novalidate>
      <section class="card mb-4">
        <div class="card-header">
          <div>
            <h2 class="card-title"><i class="bi bi-percent"></i> Informations</h2>
            <p class="card-description">Un pourcentage s'applique au total HT de la commande ; un montant fixe s'ajoute une seule fois.</p>
          </div>
        </div>
        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label" for="label">Libellé <span class="required">*</span></label>
              <input id="label" class="form-control" formControlName="label" placeholder="TVA, Timbre fiscal…"
                     [class.is-invalid]="invalid('label')" />
              <div class="invalid-feedback">Le libellé est obligatoire.</div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="type">Type <span class="required">*</span></label>
              <select id="type" class="form-select" formControlName="type">
                <option value="Percentage">Pourcentage</option>
                <option value="FixedAmount">Montant fixe</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="value">Valeur <span class="required">*</span></label>
              <div class="input-group has-validation">
                <input id="value" type="number" step="0.001" min="0" class="form-control" formControlName="value"
                       [class.is-invalid]="invalid('value')" />
                <span class="input-group-text">{{ isPercentage() ? '%' : 'TND' }}</span>
                <div class="invalid-feedback">
                  {{ isPercentage() ? 'Le taux doit être supérieur à 0 et ne pas dépasser 100.' : 'Le montant doit être supérieur à zéro.' }}
                </div>
              </div>
            </div>
            <div class="col-md-6 d-flex align-items-end">
              <div class="form-check form-switch mb-2">
                <input id="isActive" class="form-check-input" type="checkbox" role="switch" formControlName="isActive" />
                <label class="form-check-label" for="isActive">Taxe active : proposée sur les commandes</label>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div class="form-actions">
        <a class="btn btn-white" routerLink="/taxes">Annuler</a>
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
export class TaxForm implements OnInit {
  readonly id = input<string>();

  private readonly taxService = inject(TaxService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly saving = signal(false);
  protected readonly isEdit = signal(false);

  protected readonly form = this.fb.group({
    label: ['', [Validators.required, Validators.maxLength(100)]],
    type: ['Percentage' as AmountType, Validators.required],
    value: [0, [Validators.required, Validators.min(0.001)]],
    isActive: [true],
  });

  ngOnInit(): void {
    const id = Number(this.id());
    if (id) {
      this.isEdit.set(true);
      this.taxService.getById(id).pipe(ignoreHandledError()).subscribe((tax) => this.form.patchValue(tax));
    }
  }

  isPercentage(): boolean {
    return this.form.controls.type.value === 'Percentage';
  }

  invalid(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.touched && (control.invalid || (field === 'value' && this.rateAbove100()));
  }

  save(): void {
    if (this.form.invalid || this.rateAbove100()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const tax = this.form.getRawValue();
    const request = this.isEdit()
      ? this.taxService.update(Number(this.id()), tax)
      : this.taxService.create(tax);

    request.subscribe({
      next: () => {
        this.notifications.success(this.isEdit() ? 'Taxe modifiée.' : 'Taxe créée.');
        this.router.navigate(['/taxes']);
      },
      error: () => this.saving.set(false),
    });
  }

  private rateAbove100(): boolean {
    return this.isPercentage() && Number(this.form.controls.value.value) > 100;
  }
}

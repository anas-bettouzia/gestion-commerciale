import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AMOUNT_TYPE_LABELS } from '../../core/models/amount.model';
import { Tax } from '../../core/models/tax.model';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotificationService } from '../../core/services/notification.service';
import { TaxService } from '../../core/services/tax.service';
import { ignoreHandledError } from '../../core/interceptors/error.interceptor';

@Component({
  selector: 'app-tax-list',
  imports: [RouterLink, DecimalPipe],
  template: `
    <header class="page-header">
      <div>
        <h1 class="page-title">Taxes</h1>
        <p class="page-subtitle">Les taxes actives peuvent être appliquées aux commandes et s'ajoutent au total TTC.</p>
      </div>
      <div class="page-actions">
        <a class="btn btn-primary" routerLink="/taxes/new"><i class="bi bi-plus-lg"></i> Nouvelle taxe</a>
      </div>
    </header>

    <section class="card card-table">
      @if (loading()) {
        <div class="loading-state"><span class="spinner-border spinner-border-sm text-primary"></span> Chargement…</div>
      } @else if (taxes().length === 0) {
        <div class="empty-state">
          <div class="empty-state-icon"><i class="bi bi-percent"></i></div>
          <h2 class="empty-state-title">Aucune taxe pour le moment</h2>
          <p class="empty-state-text">Ajoutez la TVA, le timbre fiscal ou toute autre taxe à appliquer aux commandes.</p>
          <a class="btn btn-primary" routerLink="/taxes/new"><i class="bi bi-plus-lg"></i> Nouvelle taxe</a>
        </div>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle">
            <thead>
              <tr>
                <th>Libellé</th><th>Type</th><th class="text-end">Valeur</th><th>État</th><th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (tax of taxes(); track tax.id) {
                <tr>
                  <td class="fw-medium">{{ tax.label }}</td>
                  <td>{{ typeLabels[tax.type] }}</td>
                  <td class="text-end text-nowrap fw-semibold">
                    @if (tax.type === 'Percentage') {
                      {{ tax.value | number: '1.0-3' }} %
                    } @else {
                      {{ tax.value | number: '1.3-3' }} <span class="currency">TND</span>
                    }
                  </td>
                  <td>
                    <span class="status-pill" [class.is-success]="tax.isActive" [class.is-neutral]="!tax.isActive">
                      {{ tax.isActive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td class="text-end text-nowrap">
                    <a class="btn btn-icon" [routerLink]="['/taxes', tax.id, 'edit']" title="Modifier" aria-label="Modifier">
                      <i class="bi bi-pencil"></i>
                    </a>
                    <button type="button" class="btn btn-icon btn-icon-danger" title="Supprimer" aria-label="Supprimer"
                            (click)="delete(tax)">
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
export class TaxList implements OnInit {
  private readonly taxService = inject(TaxService);
  private readonly notifications = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  protected readonly typeLabels = AMOUNT_TYPE_LABELS;
  protected readonly taxes = signal<Tax[]>([]);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.taxService.getAll().subscribe({
      next: (taxes) => {
        this.taxes.set(taxes);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  async delete(tax: Tax): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Supprimer la taxe',
      message: `La taxe « ${tax.label} » sera supprimée définitivement.`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!confirmed) {
      return;
    }
    this.taxService.delete(tax.id).pipe(ignoreHandledError()).subscribe(() => {
      this.notifications.success('Taxe supprimée.');
      this.taxes.update((list) => list.filter((t) => t.id !== tax.id));
    });
  }
}

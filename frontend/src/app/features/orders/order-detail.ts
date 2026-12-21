import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { ClientDetails } from '../../core/models/client.model';
import { DELETE_BLOCKED_MESSAGE, EDIT_BLOCKED_MESSAGE, OrderDetails } from '../../core/models/order.model';
import { labelWithRate } from '../../core/models/amount.model';
import { ClientService } from '../../core/services/client.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotificationService } from '../../core/services/notification.service';
import { OrderService } from '../../core/services/order.service';
import { Avatar } from '../../shared/avatar';
import { OrderStatusBadge } from '../../shared/order-status-badge';
import { ignoreHandledError } from '../../core/interceptors/error.interceptor';
import { OrderPrint } from './order-print';

@Component({
  selector: 'app-order-detail',
  imports: [RouterLink, DatePipe, DecimalPipe, Avatar, OrderStatusBadge, OrderPrint],
  template: `
    @if (order(); as o) {
      <div class="d-print-none">
        <a class="page-back" routerLink="/orders"><i class="bi bi-arrow-left"></i> Commandes</a>
        <header class="page-header">
          <div>
            <div class="d-flex flex-wrap align-items-center gap-3">
              <h1 class="page-title">Commande {{ o.number }}</h1>
              <app-order-status-badge [status]="o.status" />
            </div>
            <p class="page-subtitle">
              Du {{ o.orderDate | date: 'dd/MM/yyyy' }} · {{ o.clientName }}
            </p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-white" (click)="print()"><i class="bi bi-printer"></i> Imprimer</button>
            @if (o.status === 'Draft') {
              <a class="btn btn-white" [routerLink]="['/orders', o.id, 'edit']"><i class="bi bi-pencil"></i> Modifier</a>
              <button type="button" class="btn btn-success" [disabled]="busy()" (click)="validate()">
                <i class="bi bi-check2-circle"></i> Valider la commande
              </button>
            } @else {
              <!-- Bouton grisé avec son explication au survol (portée par le <span>). -->
              <span class="d-inline-block" [title]="editBlocked">
                <button type="button" class="btn btn-white" disabled><i class="bi bi-pencil"></i> Modifier</button>
              </span>
            }
          </div>
        </header>

        @switch (o.status) {
          @case ('Draft') {
            <div class="alert alert-info d-flex gap-2 mb-4" role="status">
              <i class="bi bi-info-circle-fill"></i>
              <div><strong>Brouillon.</strong> La commande peut encore être modifiée. Sa validation décrémentera le stock des produits.</div>
            </div>
          }
          @case ('Validated') {
            <div class="alert alert-success d-flex gap-2 mb-4" role="status">
              <i class="bi bi-check-circle-fill"></i>
              <div><strong>Commande validée.</strong> Le stock des produits a été mis à jour. Pour la supprimer, il faut d'abord l'annuler.</div>
            </div>
          }
          @case ('Cancelled') {
            <div class="alert alert-danger d-flex gap-2 mb-4" role="status">
              <i class="bi bi-x-circle-fill"></i>
              <div><strong>Commande annulée.</strong> Si elle avait été validée, le stock a été restitué.</div>
            </div>
          }
        }

        <div class="row g-4">
          <div class="col-xxl-8">
            <section class="card card-table">
              <div class="card-header">
                <h2 class="card-title"><i class="bi bi-cart3"></i> Articles</h2>
                <span class="text-muted small">{{ o.lines.length }} ligne{{ o.lines.length > 1 ? 's' : '' }}</span>
              </div>
              <div class="table-responsive">
                <table class="table align-middle">
                  <thead>
                    <tr>
                      <th>Référence</th><th>Produit</th><th class="text-end">Quantité</th>
                      <th class="text-end">Prix unitaire HT</th><th class="text-end">Total ligne</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (line of o.lines; track line.id) {
                      <tr>
                        <td><span class="ref-code">{{ line.productReference }}</span></td>
                        <td class="fw-medium">{{ line.productName }}</td>
                        <td class="text-end">{{ line.quantity }}</td>
                        <td class="text-end text-nowrap text-muted">{{ line.unitPrice | number: '1.3-3' }}</td>
                        <td class="text-end text-nowrap fw-semibold">{{ line.lineTotal | number: '1.3-3' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <div class="card-body border-top">
                <dl class="totals totals-end">
                  @if (o.discounts.length > 0) {
                    <div><dt>Total des lignes</dt><dd>{{ o.subtotalHT | number: '1.3-3' }} TND</dd></div>
                    @for (discount of o.discounts; track $index) {
                      <div><dt>{{ labelWithRate(discount) }}</dt><dd>− {{ discount.amount | number: '1.3-3' }} TND</dd></div>
                    }
                    <div><dt>Total remises</dt><dd>− {{ o.totalDiscounts | number: '1.3-3' }} TND</dd></div>
                  }
                  <div><dt>Total HT</dt><dd>{{ o.totalHT | number: '1.3-3' }} TND</dd></div>
                  @for (tax of o.taxes; track tax.taxId) {
                    <div><dt>{{ labelWithRate(tax) }}</dt><dd>{{ tax.amount | number: '1.3-3' }} TND</dd></div>
                  }
                  <div><dt>Total taxes</dt><dd>{{ o.totalTaxes | number: '1.3-3' }} TND</dd></div>
                  <div class="totals-grand"><dt>Total TTC</dt><dd>{{ o.totalTTC | number: '1.3-3' }} TND</dd></div>
                </dl>
              </div>
            </section>
          </div>

          <div class="col-xxl-4">
            <div class="row g-4">
              <div class="col-md-4 col-xxl-12">
                <section class="card h-100">
                  <div class="card-header"><h2 class="card-title"><i class="bi bi-person"></i> Client</h2></div>
                  <div class="card-body">
                    <a class="entity" [routerLink]="['/clients', o.clientId]">
                      <app-avatar [name]="o.clientName" />
                      <span class="entity-text">
                        <span class="entity-name">{{ o.clientName }}</span>
                        <span class="entity-meta">Voir la fiche client</span>
                      </span>
                    </a>
                  </div>
                </section>
              </div>

              <div class="col-md-4 col-xxl-12">
                <section class="card h-100">
                  <div class="card-header"><h2 class="card-title"><i class="bi bi-file-text"></i> Informations</h2></div>
                  <div class="card-body">
                    <dl class="detail-list">
                      <div><dt>Numéro</dt><dd class="fw-semibold">{{ o.number }}</dd></div>
                      <div><dt>Date de commande</dt><dd>{{ o.orderDate | date: 'dd/MM/yyyy' }}</dd></div>
                      <div><dt>Articles</dt><dd>{{ itemCount() }}</dd></div>
                    </dl>
                  </div>
                </section>
              </div>

              <div class="col-md-4 col-xxl-12 no-print">
                <section class="card h-100">
                  <div class="card-header"><h2 class="card-title"><i class="bi bi-gear"></i> Autres actions</h2></div>
                  <div class="card-body d-grid gap-2 align-content-start">
                    @if (o.status !== 'Cancelled') {
                      <button type="button" class="btn btn-outline-warning" [disabled]="busy()" (click)="cancel()">
                        <i class="bi bi-x-circle"></i> Annuler la commande
                      </button>
                    }
                    @if (o.status !== 'Validated') {
                      <button type="button" class="btn btn-outline-danger" [disabled]="busy()" (click)="delete()">
                        <i class="bi bi-trash3"></i> Supprimer la commande
                      </button>
                    } @else {
                      <span class="d-grid" [title]="deleteBlocked">
                        <button type="button" class="btn btn-outline-danger" disabled>
                          <i class="bi bi-trash3"></i> Supprimer la commande
                        </button>
                      </span>
                      <p class="form-text mb-0">{{ deleteBlocked }}</p>
                    }
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>
      </div>

      <app-order-print class="d-none d-print-block" [order]="o" [client]="client()" />
    } @else {
      <div class="loading-state"><span class="spinner-border spinner-border-sm text-primary"></span> Chargement…</div>
    }
  `,
})
export class OrderDetail implements OnInit {
  readonly id = input.required<string>();

  private readonly orderService = inject(OrderService);
  private readonly clientService = inject(ClientService);
  private readonly notifications = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);

  protected readonly labelWithRate = labelWithRate;
  protected readonly editBlocked = EDIT_BLOCKED_MESSAGE;
  protected readonly deleteBlocked = DELETE_BLOCKED_MESSAGE;
  protected readonly order = signal<OrderDetails | null>(null);
  protected readonly client = signal<ClientDetails | null>(null);
  protected readonly busy = signal(false);

  protected readonly itemCount = computed(() =>
    (this.order()?.lines ?? []).reduce((sum, line) => sum + line.quantity, 0),
  );

  ngOnInit(): void {
    this.orderService.getById(Number(this.id())).pipe(ignoreHandledError()).subscribe((order) => {
      this.order.set(order);
      this.clientService.getById(order.clientId).pipe(ignoreHandledError()).subscribe((client) => this.client.set(client));
    });
  }

  async validate(): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Valider la commande',
      message: 'Le stock des produits sera mis à jour et la commande ne pourra plus être modifiée.',
      confirmLabel: 'Valider la commande',
    });
    if (confirmed) {
      this.run(this.orderService.validate(this.orderId), 'Commande validée, stock mis à jour.');
    }
  }

  async cancel(): Promise<void> {
    const wasValidated = this.order()?.status === 'Validated';
    const confirmed = await this.confirm.ask({
      title: 'Annuler la commande',
      message: wasValidated
        ? 'La commande passera au statut « Annulée » et le stock des produits sera restitué.'
        : 'La commande passera au statut « Annulée ».',
      confirmLabel: 'Annuler la commande',
      cancelLabel: 'Retour',
      danger: true,
    });
    if (confirmed) {
      this.run(this.orderService.cancel(this.orderId), 'Commande annulée.');
    }
  }

  async delete(): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Supprimer la commande',
      message: `La commande ${this.order()?.number} sera supprimée définitivement.`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!confirmed) {
      return;
    }
    this.busy.set(true);
    this.orderService.delete(this.orderId).subscribe({
      next: () => {
        this.notifications.success('Commande supprimée.');
        this.router.navigate(['/orders']);
      },
      error: () => this.busy.set(false),
    });
  }

  /** Le titre de l'onglet sert de nom au fichier PDF proposé par le navigateur. */
  print(): void {
    const pageTitle = document.title;
    document.title = `Bon de commande ${this.order()?.number}`;
    window.print();
    document.title = pageTitle;
  }

  private get orderId(): number {
    return Number(this.id());
  }

  private run(action: Observable<OrderDetails>, successMessage: string): void {
    this.busy.set(true);
    action.subscribe({
      next: (order) => {
        this.order.set(order);
        this.busy.set(false);
        this.notifications.success(successMessage);
      },
      error: () => this.busy.set(false),
    });
  }
}

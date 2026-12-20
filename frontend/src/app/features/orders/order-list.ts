import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DELETE_BLOCKED_MESSAGE, EDIT_BLOCKED_MESSAGE, OrderStatus, OrderSummary } from '../../core/models/order.model';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotificationService } from '../../core/services/notification.service';
import { OrderService } from '../../core/services/order.service';
import { Avatar } from '../../shared/avatar';
import { ORDER_STATUS_LABELS, OrderStatusBadge } from '../../shared/order-status-badge';
import { ignoreHandledError } from '../../core/interceptors/error.interceptor';

@Component({
  selector: 'app-order-list',
  imports: [RouterLink, DatePipe, DecimalPipe, Avatar, OrderStatusBadge],
  template: `
    <header class="page-header">
      <div>
        <h1 class="page-title">Commandes</h1>
        <p class="page-subtitle">Suivez vos commandes, du brouillon à la validation.</p>
      </div>
      <div class="page-actions">
        <a class="btn btn-primary" routerLink="/orders/new"><i class="bi bi-plus-lg"></i> Nouvelle commande</a>
      </div>
    </header>

    <section class="card card-table">
      <div class="toolbar">
        <div class="segmented" role="group" aria-label="Filtrer par statut">
          <button type="button" class="segmented-item" [class.active]="status() === ''"
                  [attr.aria-pressed]="status() === ''" (click)="filter('')">Toutes</button>
          @for (s of statuses; track s) {
            <button type="button" class="segmented-item" [class.active]="status() === s"
                    [attr.aria-pressed]="status() === s" (click)="filter(s)">{{ labels[s] }}</button>
          }
        </div>
        @if (!loading() && orders().length > 0) {
          <span class="text-muted small">{{ orders().length }} commande{{ orders().length > 1 ? 's' : '' }}</span>
        }
      </div>

      @if (loading()) {
        <div class="loading-state"><span class="spinner-border spinner-border-sm text-primary"></span> Chargement…</div>
      } @else if (orders().length === 0) {
        <div class="empty-state">
          <div class="empty-state-icon"><i class="bi bi-receipt"></i></div>
          @if (status(); as current) {
            <h2 class="empty-state-title">Aucune commande « {{ labels[current] }} »</h2>
            <p class="empty-state-text">Aucune commande n'a ce statut pour le moment.</p>
            <button type="button" class="btn btn-white" (click)="filter('')">Voir toutes les commandes</button>
          } @else {
            <h2 class="empty-state-title">Aucune commande pour le moment</h2>
            <p class="empty-state-text">Créez une commande en brouillon, puis validez-la pour mettre à jour le stock.</p>
            <a class="btn btn-primary" routerLink="/orders/new"><i class="bi bi-plus-lg"></i> Nouvelle commande</a>
          }
        </div>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle">
            <thead>
              <tr>
                <th>Numéro</th><th>Client</th><th>Date</th><th>Statut</th>
                <th class="text-end">Total HT</th><th class="text-end">Total TTC</th><th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (order of orders(); track order.id) {
                <tr>
                  <td><a class="fw-semibold text-nowrap" [routerLink]="['/orders', order.id]">{{ order.number }}</a></td>
                  <td>
                    <a class="entity" [routerLink]="['/clients', order.clientId]">
                      <app-avatar [name]="order.clientName" size="sm" />
                      <span class="entity-name fw-medium">{{ order.clientName }}</span>
                    </a>
                  </td>
                  <td class="text-nowrap">{{ order.orderDate | date: 'dd/MM/yyyy' }}</td>
                  <td><app-order-status-badge [status]="order.status" /></td>
                  <td class="text-end text-nowrap text-muted">{{ order.totalHT | number: '1.3-3' }}</td>
                  <td class="text-end text-nowrap fw-semibold">{{ order.totalTTC | number: '1.3-3' }} <span class="currency">TND</span></td>
                  <td class="text-end text-nowrap">
                    <a class="btn btn-icon" [routerLink]="['/orders', order.id]" title="Voir le détail" aria-label="Voir le détail">
                      <i class="bi bi-eye"></i>
                    </a>
                    @if (order.status === 'Draft') {
                      <a class="btn btn-icon" [routerLink]="['/orders', order.id, 'edit']" title="Modifier" aria-label="Modifier">
                        <i class="bi bi-pencil"></i>
                      </a>
                    } @else {
                      <!-- Le <span> porte l'info-bulle : un bouton désactivé ne réagit pas au survol. -->
                      <span class="d-inline-block" [title]="editBlocked">
                        <button type="button" class="btn btn-icon" disabled [attr.aria-label]="editBlocked">
                          <i class="bi bi-pencil"></i>
                        </button>
                      </span>
                    }
                    @if (order.status !== 'Validated') {
                      <button type="button" class="btn btn-icon btn-icon-danger" title="Supprimer" aria-label="Supprimer"
                              (click)="delete(order)">
                        <i class="bi bi-trash3"></i>
                      </button>
                    } @else {
                      <span class="d-inline-block" [title]="deleteBlocked">
                        <button type="button" class="btn btn-icon btn-icon-danger" disabled [attr.aria-label]="deleteBlocked">
                          <i class="bi bi-trash3"></i>
                        </button>
                      </span>
                    }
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
export class OrderList implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly notifications = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  protected readonly statuses: OrderStatus[] = ['Draft', 'Validated', 'Cancelled'];
  protected readonly labels = ORDER_STATUS_LABELS;
  protected readonly editBlocked = EDIT_BLOCKED_MESSAGE;
  protected readonly deleteBlocked = DELETE_BLOCKED_MESSAGE;

  protected readonly orders = signal<OrderSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly status = signal<OrderStatus | ''>('');

  ngOnInit(): void {
    this.load();
  }

  filter(status: OrderStatus | ''): void {
    this.status.set(status);
    this.load();
  }

  load(): void {
    this.orderService.getAll(this.status()).subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  async delete(order: OrderSummary): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Supprimer la commande',
      message: `La commande ${order.number} sera supprimée définitivement.`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!confirmed) {
      return;
    }
    this.orderService.delete(order.id).pipe(ignoreHandledError()).subscribe(() => {
      this.notifications.success('Commande supprimée.');
      this.orders.update((list) => list.filter((o) => o.id !== order.id));
    });
  }
}

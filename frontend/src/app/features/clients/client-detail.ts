import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ClientDetails } from '../../core/models/client.model';
import { ClientService } from '../../core/services/client.service';
import { Avatar } from '../../shared/avatar';
import { OrderStatusBadge } from '../../shared/order-status-badge';
import { ignoreHandledError } from '../../core/interceptors/error.interceptor';

@Component({
  selector: 'app-client-detail',
  imports: [RouterLink, DatePipe, DecimalPipe, Avatar, OrderStatusBadge],
  template: `
    @if (client(); as c) {
      <a class="page-back" routerLink="/clients"><i class="bi bi-arrow-left"></i> Clients</a>
      <header class="page-header">
        <div class="d-flex align-items-center gap-3">
          <app-avatar [name]="c.lastName + ' ' + c.firstNameOrCompany" size="lg" />
          <div>
            <h1 class="page-title">{{ c.lastName }} {{ c.firstNameOrCompany }}</h1>
            <p class="page-subtitle">Client depuis le {{ c.createdAt | date: 'dd/MM/yyyy' }}</p>
          </div>
        </div>
        <div class="page-actions">
          <a class="btn btn-white" [routerLink]="['/clients', c.id, 'edit']"><i class="bi bi-pencil"></i> Modifier</a>
          <a class="btn btn-primary" routerLink="/orders/new" [queryParams]="{ clientId: c.id }">
            <i class="bi bi-plus-lg"></i> Nouvelle commande
          </a>
        </div>
      </header>

      <div class="row g-4">
        <div class="col-lg-4">
          <section class="card">
            <div class="card-header"><h2 class="card-title">Coordonnées</h2></div>
            <div class="card-body">
              <ul class="info-list">
                <li>
                  <span class="info-icon"><i class="bi bi-envelope"></i></span>
                  <div>
                    <div class="info-label">Email</div>
                    <a class="info-value" [href]="'mailto:' + c.email">{{ c.email }}</a>
                  </div>
                </li>
                <li>
                  <span class="info-icon"><i class="bi bi-telephone"></i></span>
                  <div>
                    <div class="info-label">Téléphone</div>
                    <div class="info-value">{{ c.phone }}</div>
                  </div>
                </li>
                <li>
                  <span class="info-icon"><i class="bi bi-geo-alt"></i></span>
                  <div>
                    <div class="info-label">{{ c.addresses.length > 1 ? 'Adresses' : 'Adresse' }}</div>
                    @for (address of c.addresses; track $index) {
                      <div class="info-value address-item">
                        <div class="address-label">{{ address.label }}</div>
                        <div>{{ address.street }}</div>
                        @if (address.postalCode || address.city) { <div>{{ address.postalCode }} {{ address.city }}</div> }
                        <div>{{ address.country }}</div>
                      </div>
                    } @empty {
                      <div class="info-value"><span class="text-muted fw-normal">Non renseignée</span></div>
                    }
                  </div>
                </li>
              </ul>
            </div>
          </section>
        </div>

        <div class="col-lg-8">
          <div class="row g-3 mb-4">
            <div class="col-sm-4">
              <div class="card stat-card">
                <div class="stat-label"><i class="bi bi-receipt"></i> Commandes</div>
                <div class="stat-value">{{ c.orders.length }}</div>
              </div>
            </div>
            <div class="col-sm-4">
              <div class="card stat-card">
                <div class="stat-label"><i class="bi bi-check2-circle"></i> Total validé TTC</div>
                <div class="stat-value">{{ validatedTotal() | number: '1.3-3' }} <small>TND</small></div>
              </div>
            </div>
            <div class="col-sm-4">
              <div class="card stat-card">
                <div class="stat-label"><i class="bi bi-calendar3"></i> Dernière commande</div>
                <div class="stat-value">{{ lastOrderDate() ? (lastOrderDate() | date: 'dd/MM/yyyy') : '—' }}</div>
              </div>
            </div>
          </div>

          <section class="card card-table">
            <div class="card-header"><h2 class="card-title">Historique des commandes</h2></div>
            @if (c.orders.length === 0) {
              <div class="empty-state">
                <div class="empty-state-icon"><i class="bi bi-receipt"></i></div>
                <h3 class="empty-state-title">Aucune commande</h3>
                <p class="empty-state-text">Ce client n'a pas encore passé de commande.</p>
                <a class="btn btn-primary" routerLink="/orders/new" [queryParams]="{ clientId: c.id }">
                  <i class="bi bi-plus-lg"></i> Créer une commande
                </a>
              </div>
            } @else {
              <div class="table-responsive">
                <table class="table table-hover align-middle">
                  <thead>
                    <tr><th>Numéro</th><th>Date</th><th>Statut</th><th class="text-end">Total TTC</th><th></th></tr>
                  </thead>
                  <tbody>
                    @for (order of c.orders; track order.id) {
                      <tr>
                        <td><a class="fw-semibold" [routerLink]="['/orders', order.id]">{{ order.number }}</a></td>
                        <td>{{ order.orderDate | date: 'dd/MM/yyyy' }}</td>
                        <td><app-order-status-badge [status]="order.status" /></td>
                        <td class="text-end fw-semibold">{{ order.totalTTC | number: '1.3-3' }} <span class="currency">TND</span></td>
                        <td class="text-end">
                          <a class="btn btn-icon" [routerLink]="['/orders', order.id]" title="Voir la commande" aria-label="Voir la commande">
                            <i class="bi bi-chevron-right"></i>
                          </a>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </section>
        </div>
      </div>
    } @else {
      <div class="loading-state"><span class="spinner-border spinner-border-sm text-primary"></span> Chargement…</div>
    }
  `,
})
export class ClientDetail implements OnInit {
  readonly id = input.required<string>();

  private readonly clientService = inject(ClientService);
  protected readonly client = signal<ClientDetails | null>(null);

  protected readonly validatedTotal = computed(() =>
    (this.client()?.orders ?? [])
      .filter((order) => order.status === 'Validated')
      .reduce((sum, order) => sum + order.totalTTC, 0),
  );

  /** Date de la dernière commande (les dates ISO se trient comme du texte). */
  protected readonly lastOrderDate = computed(() => {
    const dates = (this.client()?.orders ?? []).map((order) => order.orderDate).sort();
    return dates.at(-1) ?? null;
  });

  ngOnInit(): void {
    this.clientService.getById(Number(this.id())).pipe(ignoreHandledError()).subscribe((client) => this.client.set(client));
  }
}

import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Client } from '../../core/models/client.model';
import { ClientService } from '../../core/services/client.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotificationService } from '../../core/services/notification.service';
import { ignoreHandledError } from '../../core/interceptors/error.interceptor';
import { Avatar } from '../../shared/avatar';

@Component({
  selector: 'app-client-list',
  imports: [RouterLink, FormsModule, DatePipe, Avatar],
  template: `
    <header class="page-header">
      <div>
        <h1 class="page-title">Clients</h1>
        <p class="page-subtitle">Vos clients, leurs coordonnées et leur historique de commandes.</p>
      </div>
      <div class="page-actions">
        <a class="btn btn-primary" routerLink="/clients/new"><i class="bi bi-plus-lg"></i> Nouveau client</a>
      </div>
    </header>

    <section class="card card-table">
      <form class="toolbar" role="search" (ngSubmit)="load()">
        <div class="input-icon has-action search-box">
          <i class="bi bi-search"></i>
          <input class="form-control" name="search" placeholder="Rechercher par nom, raison sociale ou email"
                 aria-label="Rechercher un client" autocomplete="off"
                 [ngModel]="search()" (ngModelChange)="onSearch($event)" />
          @if (search()) {
            <button type="button" class="input-icon-action" aria-label="Effacer la recherche" (click)="clearSearch()">
              <i class="bi bi-x-lg"></i>
            </button>
          }
        </div>
        @if (!loading() && clients().length > 0) {
          <span class="text-muted small">
            {{ clients().length }} {{ search() ? 'résultat' : 'client' }}{{ clients().length > 1 ? 's' : '' }}
          </span>
        }
      </form>

      @if (loading()) {
        <div class="loading-state"><span class="spinner-border spinner-border-sm text-primary"></span> Chargement…</div>
      } @else if (clients().length === 0) {
        <div class="empty-state">
          @if (search()) {
            <div class="empty-state-icon"><i class="bi bi-search"></i></div>
            <h2 class="empty-state-title">Aucun résultat</h2>
            <p class="empty-state-text">Aucun client ne correspond à « {{ search() }} ».</p>
            <button type="button" class="btn btn-white" (click)="clearSearch()">Effacer la recherche</button>
          } @else {
            <div class="empty-state-icon"><i class="bi bi-people"></i></div>
            <h2 class="empty-state-title">Aucun client pour le moment</h2>
            <p class="empty-state-text">Ajoutez votre premier client pour pouvoir lui créer des commandes.</p>
            <a class="btn btn-primary" routerLink="/clients/new"><i class="bi bi-plus-lg"></i> Nouveau client</a>
          }
        </div>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle">
            <thead>
              <tr>
                <th>Client</th><th>Email</th><th>Téléphone</th><th>Ville</th><th>Client depuis</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (client of clients(); track client.id) {
                <tr>
                  <td>
                    <a class="entity" [routerLink]="['/clients', client.id]">
                      <app-avatar [name]="client.lastName + ' ' + client.firstNameOrCompany" />
                      <span class="entity-text">
                        <span class="entity-name">{{ client.lastName }}</span>
                        <span class="entity-meta">{{ client.firstNameOrCompany }}</span>
                      </span>
                    </a>
                  </td>
                  <td>{{ client.email }}</td>
                  <td class="text-nowrap">{{ client.phone }}</td>
                  <td>{{ city(client) }}</td>
                  <td class="text-nowrap text-muted">{{ client.createdAt | date: 'dd/MM/yyyy' }}</td>
                  <td class="text-end text-nowrap">
                    <a class="btn btn-icon" [routerLink]="['/clients', client.id]" title="Voir la fiche" aria-label="Voir la fiche">
                      <i class="bi bi-eye"></i>
                    </a>
                    <a class="btn btn-icon" [routerLink]="['/clients', client.id, 'edit']" title="Modifier" aria-label="Modifier">
                      <i class="bi bi-pencil"></i>
                    </a>
                    <button type="button" class="btn btn-icon btn-icon-danger" title="Supprimer" aria-label="Supprimer"
                            (click)="delete(client)">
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
export class ClientList implements OnInit {
  private readonly clientService = inject(ClientService);
  private readonly notifications = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  protected readonly clients = signal<Client[]>([]);
  protected readonly loading = signal(true);
  protected readonly search = signal('');
  private searchTimer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.load();
  }

  city(client: Client): string {
    return client.addresses[0]?.city || '—';
  }

  load(): void {
    clearTimeout(this.searchTimer);
    this.clientService.getAll(this.search()).subscribe({
      next: (clients) => {
        this.clients.set(clients);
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

  async delete(client: Client): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Supprimer le client',
      message: `Le client « ${client.lastName} ${client.firstNameOrCompany} » sera supprimé définitivement.`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!confirmed) {
      return;
    }
    this.clientService.delete(client.id).pipe(ignoreHandledError()).subscribe(() => {
      this.notifications.success('Client supprimé.');
      this.clients.update((list) => list.filter((c) => c.id !== client.id));
    });
  }
}

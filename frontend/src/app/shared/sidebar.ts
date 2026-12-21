import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { COMPANY } from '../core/company';
import { AuthService } from '../core/services/auth.service';
import { Avatar } from './avatar';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, Avatar],
  host: { '(document:keydown.escape)': 'open.set(false)' },
  template: `
    <header class="app-topbar">
      <button type="button" class="btn btn-icon" aria-label="Ouvrir le menu" (click)="open.set(true)">
        <i class="bi bi-list"></i>
      </button>
      <a class="brand" routerLink="/orders">
        <img class="brand-img" [src]="company.logo" [alt]="company.name" />
        <span class="brand-app">Gestion commerciale</span>
      </a>
    </header>

    @if (open()) {
      <div class="app-sidebar-backdrop" (click)="open.set(false)"></div>
    }

    <aside class="app-sidebar" [class.is-open]="open()">
      <a class="brand sidebar-brand" routerLink="/orders" (click)="open.set(false)">
        <img class="brand-img" [src]="company.logoOnDark" [alt]="company.name" />
        <span class="brand-app">Gestion commerciale</span>
      </a>

      <p class="sidebar-section">Menu</p>
      <nav aria-label="Menu principal">
        <ul class="sidebar-nav">
          @for (item of menu; track item.link) {
            <li>
              <a class="sidebar-link" [routerLink]="item.link" routerLinkActive="active" (click)="open.set(false)">
                <i [class]="'bi ' + item.icon"></i> {{ item.label }}
              </a>
            </li>
          }
        </ul>
      </nav>

      <div class="sidebar-footer">
        <app-avatar [name]="auth.username()" size="sm" />
        <div class="sidebar-user">
          <div class="sidebar-user-name">{{ auth.username() }}</div>
          <div class="sidebar-user-status">Connecté</div>
        </div>
        <button type="button" class="sidebar-logout" title="Déconnexion" aria-label="Déconnexion" (click)="auth.logout()">
          <i class="bi bi-box-arrow-right"></i>
        </button>
      </div>
    </aside>
  `,
})
export class Sidebar {
  protected readonly auth = inject(AuthService);
  protected readonly company = COMPANY;

  protected readonly open = signal(false);

  protected readonly menu = [
    { link: '/clients', label: 'Clients', icon: 'bi-people' },
    { link: '/products', label: 'Produits', icon: 'bi-box-seam' },
    { link: '/orders', label: 'Commandes', icon: 'bi-receipt' },
    { link: '/taxes', label: 'Taxes', icon: 'bi-percent' },
  ];
}

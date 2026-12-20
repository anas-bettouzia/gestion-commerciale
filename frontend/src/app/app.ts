import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { ConfirmDialog } from './shared/confirm-dialog';
import { Notifications } from './shared/notifications';
import { Sidebar } from './shared/sidebar';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Sidebar, Notifications, ConfirmDialog],
  template: `
    <div class="app-layout" [class.has-sidebar]="auth.isLoggedIn()">
      @if (auth.isLoggedIn()) {
        <app-sidebar />
      }
      <main class="app-content">
        <div class="app-container">
          <router-outlet />
        </div>
      </main>
    </div>
    <app-notifications />
    <app-confirm-dialog />
  `,
})
export class App {
  protected readonly auth = inject(AuthService);
}

import { Component, inject } from '@angular/core';
import { NotificationService } from '../core/services/notification.service';

@Component({
  selector: 'app-notifications',
  template: `
    <div class="toast-zone">
      @for (n of notifications.notifications(); track n.id) {
        <div class="app-toast is-{{ n.type }}" [attr.role]="n.type === 'danger' ? 'alert' : 'status'">
          <span class="app-toast-icon">
            @if (n.type === 'success') {
              <i class="bi bi-check-circle-fill"></i>
            } @else {
              <i class="bi bi-exclamation-circle-fill"></i>
            }
          </span>
          <p class="app-toast-message">{{ n.message }}</p>
          <button type="button" class="btn-close" aria-label="Fermer" (click)="notifications.dismiss(n.id)"></button>
        </div>
      }
    </div>
  `,
})
export class Notifications {
  protected readonly notifications = inject(NotificationService);
}

import { Injectable, signal } from '@angular/core';

export interface Notification {
  id: number;
  type: 'success' | 'danger';
  message: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private nextId = 1;
  readonly notifications = signal<Notification[]>([]);

  success(message: string): void {
    this.show('success', message);
  }

  error(message: string): void {
    this.show('danger', message);
  }

  dismiss(id: number): void {
    this.notifications.update((list) => list.filter((n) => n.id !== id));
  }

  private show(type: Notification['type'], message: string): void {
    const notification = { id: this.nextId++, type, message };
    this.notifications.update((list) => [...list, notification]);
    setTimeout(() => this.dismiss(notification.id), 5000);
  }
}

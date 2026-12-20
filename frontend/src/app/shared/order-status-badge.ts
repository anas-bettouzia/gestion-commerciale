import { Component, computed, input } from '@angular/core';
import { OrderStatus } from '../core/models/order.model';

const LABELS: Record<OrderStatus, string> = {
  Draft: 'Brouillon',
  Validated: 'Validée',
  Cancelled: 'Annulée',
};

const CSS_CLASSES: Record<OrderStatus, string> = {
  Draft: 'is-neutral',
  Validated: 'is-success',
  Cancelled: 'is-danger',
};

@Component({
  selector: 'app-order-status-badge',
  template: `<span [class]="cssClass()">{{ label() }}</span>`,
})
export class OrderStatusBadge {
  readonly status = input.required<OrderStatus>();
  protected readonly label = computed(() => LABELS[this.status()]);
  protected readonly cssClass = computed(() => 'status-pill ' + CSS_CLASSES[this.status()]);
}

export const ORDER_STATUS_LABELS = LABELS;

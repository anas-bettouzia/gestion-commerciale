import { Component, computed, input } from '@angular/core';
import { LOW_STOCK_THRESHOLD } from '../core/models/product.model';

type StockLevel = 'out' | 'low' | 'ok';

const LABELS: Record<StockLevel, string> = {
  out: 'Rupture',
  low: 'Stock faible',
  ok: 'En stock',
};

const CSS_CLASSES: Record<StockLevel, string> = {
  out: 'is-danger',
  low: 'is-warning',
  ok: 'is-success',
};

@Component({
  selector: 'app-stock-badge',
  template: `<span [class]="cssClass()">{{ label() }}</span>`,
})
export class StockBadge {
  readonly quantity = input.required<number>();

  private readonly level = computed<StockLevel>(() => {
    if (this.quantity() <= 0) {
      return 'out';
    }
    return this.quantity() < LOW_STOCK_THRESHOLD ? 'low' : 'ok';
  });

  protected readonly label = computed(() => LABELS[this.level()]);
  protected readonly cssClass = computed(() => 'status-pill ' + CSS_CLASSES[this.level()]);
}

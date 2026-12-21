import { formatNumber } from '@angular/common';

export type AmountType = 'Percentage' | 'FixedAmount';

export const AMOUNT_TYPE_LABELS: Record<AmountType, string> = {
  Percentage: 'Pourcentage',
  FixedAmount: 'Montant fixe',
};

export interface AmountItem {
  type: AmountType;
  value: number;
}

/** Un pourcentage s'applique à la base, un montant fixe compte une seule fois ; arrondi au millime. */
export function computeAmount(item: AmountItem, base: number): number {
  const amount = item.type === 'Percentage' ? (base * item.value) / 100 : item.value;
  return Math.round(amount * 1000) / 1000;
}

export function labelWithRate(item: { label: string; type: AmountType; value: number }): string {
  return item.type === 'Percentage' ? `${item.label} (${formatNumber(item.value, 'fr-FR', '1.0-3')} %)` : item.label;
}

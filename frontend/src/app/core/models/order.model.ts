import { AmountItem, AmountType, computeAmount } from './amount.model';

export type OrderStatus = 'Draft' | 'Validated' | 'Cancelled';

export const EDIT_BLOCKED_MESSAGE = 'Seule une commande en brouillon peut être modifiée.';
export const DELETE_BLOCKED_MESSAGE = "Commande validée : annulez-la d'abord pour pouvoir la supprimer.";

export interface OrderLine {
  id: number;
  productId: number;
  productReference: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderSummary {
  id: number;
  number: string;
  clientId: number;
  clientName: string;
  orderDate: string;
  status: OrderStatus;
  totalHT: number;
  totalDiscounts: number;
  totalTaxes: number;
  totalTTC: number;
}

export interface OrderDiscount {
  label: string;
  type: AmountType;
  value: number;
  amount: number;
}

export interface OrderTax {
  taxId: number;
  label: string;
  type: AmountType;
  value: number;
  amount: number;
}

export interface OrderDetails extends OrderSummary {
  subtotalHT: number;
  lines: OrderLine[];
  discounts: OrderDiscount[];
  taxes: OrderTax[];
}

export interface OrderSave {
  clientId: number;
  orderDate: string | null;
  lines: { productId: number; quantity: number }[];
  discounts: { label: string; type: AmountType; value: number }[];
  taxIds: number[];
}

export interface OrderTotals {
  linesTotal: number;
  totalDiscounts: number;
  totalHT: number;
  totalTaxes: number;
  totalTTC: number;
}

/** Même calcul que OrderCalculator côté serveur : lignes, remises, total HT, taxes, total TTC. */
export function calculateOrderTotals(lineTotals: number[], discounts: AmountItem[], taxes: AmountItem[]): OrderTotals {
  const linesTotal = sum(lineTotals);
  const totalDiscounts = sum(discounts.map((d) => computeAmount(d, linesTotal)));
  const totalHT = linesTotal - totalDiscounts;
  const totalTaxes = sum(taxes.map((t) => computeAmount(t, totalHT)));
  return { linesTotal, totalDiscounts, totalHT, totalTaxes, totalTTC: totalHT + totalTaxes };
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

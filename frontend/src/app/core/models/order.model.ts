export type OrderStatus = 'Draft' | 'Validated' | 'Cancelled';

/** TVA fixe (le calcul officiel est fait par le serveur). */
export const VAT_RATE = 0.19;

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
  totalTTC: number;
}

export interface OrderDetails extends OrderSummary {
  totalVAT: number;
  lines: OrderLine[];
}

export interface OrderSave {
  clientId: number;
  orderDate: string | null;
  lines: { productId: number; quantity: number }[];
}

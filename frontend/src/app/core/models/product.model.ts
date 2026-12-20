export interface Product {
  id: number;
  reference: string;
  name: string;
  description: string | null;
  unitPriceHT: number;
  stockQuantity: number;
  createdAt: string;
}

export type ProductSave = Omit<Product, 'id' | 'createdAt'>;

export const LOW_STOCK_THRESHOLD = 5;

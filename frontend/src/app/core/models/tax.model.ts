import { AmountType } from './amount.model';

export interface Tax {
  id: number;
  label: string;
  type: AmountType;
  value: number;
  isActive: boolean;
  createdAt: string;
}

export type TaxSave = Omit<Tax, 'id' | 'createdAt'>;

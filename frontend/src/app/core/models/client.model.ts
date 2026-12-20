import { OrderSummary } from './order.model';

export interface Address {
  label: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface Client {
  id: number;
  lastName: string;
  firstNameOrCompany: string;
  email: string;
  phone: string;
  addresses: Address[];
  createdAt: string;
}

export interface ClientDetails extends Client {
  orders: OrderSummary[];
}

export type ClientSave = Omit<Client, 'id' | 'createdAt'>;

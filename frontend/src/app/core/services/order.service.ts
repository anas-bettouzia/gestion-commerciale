import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { OrderDetails, OrderSave, OrderStatus, OrderSummary } from '../models/order.model';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/orders`;

  getAll(status: OrderStatus | '' = ''): Observable<OrderSummary[]> {
    const params = status ? new HttpParams().set('status', status) : undefined;
    return this.http.get<OrderSummary[]>(this.url, { params });
  }

  getById(id: number): Observable<OrderDetails> {
    return this.http.get<OrderDetails>(`${this.url}/${id}`);
  }

  create(order: OrderSave): Observable<OrderDetails> {
    return this.http.post<OrderDetails>(this.url, order);
  }

  update(id: number, order: OrderSave): Observable<OrderDetails> {
    return this.http.put<OrderDetails>(`${this.url}/${id}`, order);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  validate(id: number): Observable<OrderDetails> {
    return this.http.post<OrderDetails>(`${this.url}/${id}/validate`, {});
  }

  cancel(id: number): Observable<OrderDetails> {
    return this.http.post<OrderDetails>(`${this.url}/${id}/cancel`, {});
  }
}

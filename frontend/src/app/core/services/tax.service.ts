import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Tax, TaxSave } from '../models/tax.model';

@Injectable({ providedIn: 'root' })
export class TaxService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/taxes`;

  getAll(): Observable<Tax[]> {
    return this.http.get<Tax[]>(this.url);
  }

  getById(id: number): Observable<Tax> {
    return this.http.get<Tax>(`${this.url}/${id}`);
  }

  create(tax: TaxSave): Observable<Tax> {
    return this.http.post<Tax>(this.url, tax);
  }

  update(id: number, tax: TaxSave): Observable<Tax> {
    return this.http.put<Tax>(`${this.url}/${id}`, tax);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

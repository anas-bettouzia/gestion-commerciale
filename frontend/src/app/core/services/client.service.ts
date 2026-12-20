import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Client, ClientDetails, ClientSave } from '../models/client.model';

@Injectable({ providedIn: 'root' })
export class ClientService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/clients`;

  getAll(search = ''): Observable<Client[]> {
    const params = search ? new HttpParams().set('search', search) : undefined;
    return this.http.get<Client[]>(this.url, { params });
  }

  getById(id: number): Observable<ClientDetails> {
    return this.http.get<ClientDetails>(`${this.url}/${id}`);
  }

  create(client: ClientSave): Observable<Client> {
    return this.http.post<Client>(this.url, client);
  }

  update(id: number, client: ClientSave): Observable<Client> {
    return this.http.put<Client>(`${this.url}/${id}`, client);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

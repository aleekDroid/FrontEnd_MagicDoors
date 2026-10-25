// src/app/core/services/building.service.ts
import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { Building } from '../models/building.model';
import { environment } from '../config/environment';

@Injectable({ providedIn: 'root' })
export class BuildingService {
  private http = inject(HttpClient);
  private readonly API_URL = `${environment.apiUrl}/edificios`;

  // ── Estado (Signals) ──
  readonly buildings = signal<Building[]>([]);
  readonly loading   = signal(false);
  readonly error     = signal<string | null>(null);

  readonly hasBuildings = computed(() => this.buildings().length > 0);

  /** GET /api/edificios → actualiza el signal `buildings`. */
  getAll(incluirInactivos = false): Observable<Building[]> {
    this.loading.set(true);
    this.error.set(null);
    const url = incluirInactivos ? `${this.API_URL}?incluirInactivos=true` : this.API_URL;
    return this.http.get<Building[]>(url).pipe(
      tap(data => {
        this.buildings.set(data);
        this.loading.set(false);
      }),
      catchError(err => {
        console.error('[BuildingService] Error al cargar edificios', err);
        this.error.set('No se pudieron cargar los edificios.');
        this.loading.set(false);
        return of([] as Building[]);
      })
    );
  }

  /** GET /api/edificios/:id */
  getById(id: string): Observable<Building> {
    return this.http.get<Building>(`${this.API_URL}/${id}`);
  }

  /** POST /api/edificios */
  create(building: Partial<Building>): Observable<Building> {
    return this.http.post<Building>(this.API_URL, building).pipe(
      tap(newBuilding => {
        this.buildings.update(list => [...list, newBuilding]);
      })
    );
  }

  /** PUT /api/edificios/:id */
  update(id: string, building: Partial<Building>): Observable<Building> {
    return this.http.put<Building>(`${this.API_URL}/${id}`, building).pipe(
      tap(updated => {
        this.buildings.update(list =>
          list.map(b => (b.id === id ? { ...b, ...updated } : b))
        );
      })
    );
  }
}

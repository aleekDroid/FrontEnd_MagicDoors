// src/app/core/services/dashboard.service.ts
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, finalize, map, tap } from 'rxjs/operators';
import { DashboardAnalytics, DashboardAnalyticsResponse, DashboardStats } from '../models/dashboard.model';
import { environment } from '../config/environment';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private http = inject(HttpClient);
  private readonly API_URL = `${environment.apiUrl}/dashboard`;

  // ── Estado (Signals) ──
  readonly stats       = signal<DashboardStats | null>(null);
  readonly loading     = signal(false);
  readonly error       = signal<string | null>(null);
  readonly lastUpdated = signal<Date | null>(null);

  // ── Estado de analitica (independiente de los KPIs base) ──
  readonly analytics        = signal<DashboardAnalytics | null>(null);
  readonly analyticsLoading = signal(false);
  readonly analyticsError   = signal<string | null>(null);

  /** GET /api/dashboard/stats -> actualiza el signal `stats`. */
  getStats(): Observable<DashboardStats> {
    this.loading.set(true);
    this.error.set(null);
    return this.http.get<DashboardStats>(`${this.API_URL}/stats`).pipe(
      tap(data => {
        this.stats.set(data);
        this.lastUpdated.set(new Date());
      }),
      catchError(err => {
        console.error('[DashboardService] Error al cargar estadisticas', err);
        this.error.set('No se pudieron cargar las estadísticas del dashboard.');
        return throwError(() => err);
      }),
      finalize(() => this.loading.set(false))
    );
  }

  /** GET /api/dashboard/analytics?dias=N -> actualiza el signal `analytics`. */
  getAnalytics(dias = 7): Observable<DashboardAnalytics> {
    this.analyticsLoading.set(true);
    this.analyticsError.set(null);
    const params = new HttpParams().set('dias', dias);
    return this.http.get<DashboardAnalyticsResponse>(`${this.API_URL}/analytics`, { params }).pipe(
      map(res => res.analytics),
      tap(data => this.analytics.set(data)),
      catchError(err => {
        console.error('[DashboardService] Error al cargar analitica', err);
        this.analyticsError.set('No se pudo cargar la analítica de accesos.');
        return throwError(() => err);
      }),
      finalize(() => this.analyticsLoading.set(false))
    );
  }
}

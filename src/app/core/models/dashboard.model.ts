// src/app/core/models/dashboard.model.ts

export interface DashboardKpis {
  totalAulas:         number;
  aulasEnClase:       number;
  aulasLibres:        number;
  aulasMantenimiento: number;
  totalEdificios:     number;
  aulasConHardware:   number;
  totalUsuarios:      number;
  anomaliasHoy:       number;
}

export interface OcupacionEdificio {
  edificioId:          string;
  edificioNombre:      string;
  edificioCodigo:      string;
  totalAulas:          number;
  ocupadas:            number;
  porcentajeOcupacion: number;
}

export interface RegistroAcceso {
  id:          number;
  aula_nombre: string;
  accion:      string;
  motivo:      string | null;
  timestamp:   string;
}

export interface DashboardStats {
  kpis:                 DashboardKpis;
  ocupacionPorEdificio: OcupacionEdificio[];
  anomaliasRecientes:   RegistroAcceso[];
  ultimosAccesos:       RegistroAcceso[];
}

// ─── Analitica (GET /api/dashboard/analytics) ────────────────────────────────

export interface PanoramaAccesos {
  exitosos:  number;
  denegados: number;
}

export interface EvolucionDia {
  /** Fecha en formato YYYY-MM-DD. */
  dia:   string;
  fecha: string;
  total: number;
}

export interface DenegadosPuerta {
  aula:      string;
  denegados: number;
}

export interface DenegadosEdificio {
  edificio:  string;
  codigo:    string;
  denegados: number;
}

export interface HoraPico {
  hora:    number;
  trafico: number;
}

export interface RegistroTiempoReal {
  id:              number;
  timestamp:       string;
  usuario:         string;
  aula_nombre:     string;
  edificio_nombre: string;
  edificio_codigo: string;
  accion:          string;
  motivo:          string | null;
  estado:          'Permitido' | 'Bloqueado';
}

export interface DashboardAnalytics {
  periodoDias:          number;
  panoramaAccesos:      PanoramaAccesos;
  evolucionUso:         EvolucionDia[];
  denegadosPorPuerta:   DenegadosPuerta[];
  denegadosPorEdificio: DenegadosEdificio[];
  horasPico:            HoraPico[];
  registroReciente:     RegistroTiempoReal[];
}

export interface DashboardAnalyticsResponse {
  analytics: DashboardAnalytics;
}

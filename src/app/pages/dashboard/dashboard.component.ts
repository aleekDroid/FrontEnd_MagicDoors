// src/app/pages/dashboard/dashboard.component.ts
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../core/services/dashboard.service';
import { OcupacionEdificio } from '../../core/models/dashboard.model';

type KpiTone = 'blue' | 'navy' | 'amber' | 'danger' | 'success';

interface KpiCard {
  id:       string;
  label:    string;
  icon:     string;
  value:    string;
  caption:  string;
  tone:     KpiTone;
  progress?: number;
}

const MOTIVO_LABELS: Record<string, string> = {
  llegada_tarde:              'Llegada fuera de rango',
  fuera_de_ventana:           'Fuera de horario',
  sin_sesion_programada:      'Sin clase programada',
  aula_ocupada_otro_profesor: 'Aula ocupada por otro docente',
  aula_en_mantenimiento:      'Aula en mantenimiento',
  llegada_anticipada:         'Llegada anticipada',
  clase_ya_terminada:         'Clase ya terminada',
  acceso_autorizado:          'Acceso autorizado',
  fin_clase_voluntario:       'Fin de clase',
  llave_maestra_admin:        'Llave maestra (admin)',
  cierre_automatico_sistema:  'Cierre automático',
  sesion_activa:              'Sesión activa',
};

const ACCION_META: Record<string, { label: string; icon: string; tone: string }> = {
  entrada:   { label: 'Entrada',   icon: 'login',        tone: 'success' },
  salida:    { label: 'Salida',    icon: 'logout',       tone: 'blue'    },
  permitido: { label: 'Permitido', icon: 'check_circle', tone: 'success' },
  denegado:  { label: 'Denegado',  icon: 'block',        tone: 'danger'  },
};

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit, OnDestroy {
  private dashboardService = inject(DashboardService);

  readonly stats            = this.dashboardService.stats;
  readonly loading          = this.dashboardService.loading;
  readonly error            = this.dashboardService.error;
  readonly lastUpdated      = this.dashboardService.lastUpdated;

  readonly analytics        = this.dashboardService.analytics;
  readonly analyticsLoading = this.dashboardService.analyticsLoading;
  readonly analyticsError   = this.dashboardService.analyticsError;

  readonly selectedDias     = signal<number>(7);

  private readonly now      = signal(Date.now());
  private refreshTimer?: ReturnType<typeof setInterval>;
  private clockTimer?:   ReturnType<typeof setInterval>;
  private readonly REFRESH_INTERVAL_MS = 30_000;

  readonly porcentajeOcupacion = computed(() => {
    const k = this.stats()?.kpis;
    if (!k || k.totalAulas === 0) return 0;
    return Math.round((k.aulasEnClase / k.totalAulas) * 100);
  });

  readonly kpiCards = computed<KpiCard[]>(() => {
    const k = this.stats()?.kpis;
    if (!k) return [];
    const hwPct = k.totalAulas > 0 ? Math.round((k.aulasConHardware / k.totalAulas) * 100) : 0;

    return [
      {
        id: 'kpi-ocupacion',
        label: 'Ocupación de Aulas',
        icon: 'meeting_room',
        value: `${this.porcentajeOcupacion()}%`,
        caption: `${k.aulasEnClase} en clase · ${k.aulasLibres} libres`,
        tone: 'blue',
        progress: this.porcentajeOcupacion(),
      },
      {
        id: 'kpi-edificios',
        label: 'Edificios Activos',
        icon: 'domain',
        value: String(k.totalEdificios),
        caption: `${k.totalAulas} aulas registradas`,
        tone: 'navy',
      },
      {
        id: 'kpi-hardware',
        label: 'Cerradura Física Conectada',
        icon: 'memory',
        value: String(k.aulasConHardware),
        caption: `${hwPct}% de las aulas con hardware`,
        tone: 'success',
        progress: hwPct,
      },
      {
        id: 'kpi-anomalias',
        label: 'Anomalías Hoy',
        icon: 'gpp_maybe',
        value: String(k.anomaliasHoy),
        caption: k.anomaliasHoy === 0 ? 'Sin intentos denegados' : 'Intentos de acceso denegados',
        tone: 'danger',
      },
      {
        id: 'kpi-mantenimiento',
        label: 'En Mantenimiento',
        icon: 'construction',
        value: String(k.aulasMantenimiento),
        caption: 'Aulas fuera de servicio',
        tone: 'amber',
      },
      {
        id: 'kpi-usuarios',
        label: 'Usuarios Activos',
        icon: 'group',
        value: String(k.totalUsuarios),
        caption: 'Cuentas habilitadas',
        tone: 'navy',
      },
    ];
  });

  readonly edificios      = computed(() => this.stats()?.ocupacionPorEdificio ?? []);
  readonly accesos        = computed(() => this.stats()?.ultimosAccesos ?? []);
  readonly anomalias      = computed(() => this.stats()?.anomaliasRecientes ?? []);
  readonly isFirstLoad    = computed(() => this.loading() && !this.stats());

  // ── Analytics Helpers ────────────────────────────────────────────────────────
  readonly panorama = computed(() => {
    const data = this.analytics()?.panoramaAccesos;
    const exitosos = data?.exitosos ?? 0;
    const denegados = data?.denegados ?? 0;
    const total = exitosos + denegados;
    const pctExitosos = total > 0 ? Math.round((exitosos / total) * 100) : 100;
    const pctDenegados = total > 0 ? 100 - pctExitosos : 0;
    return { exitosos, denegados, total, pctExitosos, pctDenegados };
  });

  readonly maxEvolucion = computed(() => {
    const list = this.analytics()?.evolucionUso ?? [];
    return Math.max(1, ...list.map(item => item.total));
  });

  readonly maxDenegadosPuerta = computed(() => {
    const list = this.analytics()?.denegadosPorPuerta ?? [];
    return Math.max(1, ...list.map(item => item.denegados));
  });

  readonly maxDenegadosEdificio = computed(() => {
    const list = this.analytics()?.denegadosPorEdificio ?? [];
    return Math.max(1, ...list.map(item => item.denegados));
  });

  readonly maxHorasPico = computed(() => {
    const list = this.analytics()?.horasPico ?? [];
    return Math.max(1, ...list.map(item => item.trafico));
  });

  ngOnInit(): void {
    this.refresh();

    this.refreshTimer = setInterval(() => {
      if (document.visibilityState === 'visible' && !this.loading()) this.refresh();
    }, this.REFRESH_INTERVAL_MS);

    this.clockTimer = setInterval(() => this.now.set(Date.now()), 15_000);
  }

  ngOnDestroy(): void {
    clearInterval(this.refreshTimer);
    clearInterval(this.clockTimer);
  }

  refresh(): void {
    this.dashboardService.getStats().subscribe({
      next: () => this.now.set(Date.now()),
      error: () => {},
    });
    this.dashboardService.getAnalytics(this.selectedDias()).subscribe({
      error: () => {},
    });
  }

  changePeriodo(dias: number): void {
    this.selectedDias.set(dias);
    this.dashboardService.getAnalytics(dias).subscribe();
  }

  // ── Helpers ─────────────────────────────────────────────────────────────────
  motivoLabel(motivo: string | null): string {
    if (!motivo) return 'Sin motivo registrado';
    return MOTIVO_LABELS[motivo] ?? motivo.replace(/_/g, ' ');
  }

  accionMeta(accion: string): { label: string; icon: string; tone: string } {
    return ACCION_META[accion] ?? { label: accion, icon: 'info', tone: 'blue' };
  }

  timeAgo(isoString: string): string {
    const diff = Math.max(0, Math.floor((this.now() - new Date(isoString).getTime()) / 1000));
    if (diff < 60)    return 'Hace un momento';
    if (diff < 3600)  return `Hace ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `Hace ${Math.floor(diff / 3600)} h`;
    const days = Math.floor(diff / 86400);
    return days === 1 ? 'Hace 1 día' : `Hace ${days} días`;
  }

  occupancyLevel(e: OcupacionEdificio): 'low' | 'mid' | 'high' {
    if (e.porcentajeOcupacion >= 75) return 'high';
    if (e.porcentajeOcupacion >= 40) return 'mid';
    return 'low';
  }

  formatHoraLabel(h: number): string {
    return `${h.toString().padStart(2, '0')}:00`;
  }
}

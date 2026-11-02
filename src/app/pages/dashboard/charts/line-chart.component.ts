// src/app/pages/dashboard/charts/line-chart.component.ts
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface LinePoint {
  label: string;
  value: number;
  /** Texto opcional del tooltip; por defecto `label`. */
  hint?: string;
}

interface PlotPoint extends LinePoint {
  x: number;
  y: number;
  showLabel: boolean;
}

let nextId = 0;

/** Grafica de linea con area degradada en SVG puro. */
@Component({
  selector: 'app-line-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './line-chart.component.scss',
  template: `
    <svg class="line-chart" [attr.viewBox]="'0 0 ' + W + ' ' + H" role="img" [attr.aria-label]="ariaLabel()">
      <defs>
        <linearGradient [attr.id]="gradientId" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stop-color="var(--color-blue)" stop-opacity="0.32" />
          <stop offset="100%" stop-color="var(--color-blue)" stop-opacity="0" />
        </linearGradient>
      </defs>

      @for (t of ticks(); track t.value) {
        <line class="grid" [attr.x1]="PAD_L" [attr.x2]="W - PAD_R" [attr.y1]="t.y" [attr.y2]="t.y" />
        <text class="axis y-axis" [attr.x]="PAD_L - 8" [attr.y]="t.y + 4" text-anchor="end">{{ t.value }}</text>
      }

      @if (points().length > 1) {
        <path class="area" [attr.d]="areaPath()" [attr.fill]="'url(#' + gradientId + ')'" />
        <path class="line" [attr.d]="linePath()" />
      }

      @for (p of points(); track $index) {
        <g class="point">
          <circle class="dot-halo" [attr.cx]="p.x" [attr.cy]="p.y" r="10" />
          <circle class="dot" [attr.cx]="p.x" [attr.cy]="p.y" r="4.5" />
          <title>{{ p.hint || p.label }}: {{ p.value }}</title>
        </g>
        @if (p.showLabel) {
          <text class="axis x-axis" [attr.x]="p.x" [attr.y]="H - 8" text-anchor="middle">{{ p.label }}</text>
        }
      }
    </svg>
  `,
})
export class LineChartComponent {
  readonly data = input.required<LinePoint[]>();

  readonly W = 640;
  readonly H = 240;
  readonly PAD_L = 40;
  readonly PAD_R = 18;
  private readonly PAD_T = 18;
  private readonly PAD_B = 34;

  readonly gradientId = `line-grad-${nextId++}`;

  /** Maximo "redondo" del eje Y, divisible entre 4 para las lineas guia. */
  private readonly yMax = computed(() => {
    const max = Math.max(0, ...this.data().map(d => d.value));
    return Math.max(4, Math.ceil(max / 4) * 4);
  });

  readonly ticks = computed(() => {
    const max = this.yMax();
    return [0, 1, 2, 3, 4].map(i => {
      const value = (max / 4) * i;
      return { value, y: this.yFor(value) };
    });
  });

  readonly points = computed<PlotPoint[]>(() => {
    const data = this.data();
    const n = data.length;
    const plotW = this.W - this.PAD_L - this.PAD_R;
    const step = Math.ceil(n / 8); // como maximo ~8 etiquetas en el eje X
    return data.map((d, i) => ({
      ...d,
      x: n === 1 ? this.PAD_L + plotW / 2 : this.PAD_L + (i * plotW) / (n - 1),
      y: this.yFor(d.value),
      showLabel: i % step === 0 || i === n - 1,
    }));
  });

  /** Curva suave con puntos de control horizontales (no sobrepasa los valores). */
  readonly linePath = computed(() => {
    const pts = this.points();
    if (pts.length === 0) return '';
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const mx = (p0.x + p1.x) / 2;
      d += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  });

  readonly areaPath = computed(() => {
    const pts = this.points();
    if (pts.length < 2) return '';
    const baseY = this.yFor(0);
    return `${this.linePath()} L ${pts[pts.length - 1].x} ${baseY} L ${pts[0].x} ${baseY} Z`;
  });

  readonly ariaLabel = computed(() =>
    this.data().map(d => `${d.hint || d.label}: ${d.value}`).join(', ')
  );

  private yFor(value: number): number {
    const plotH = this.H - this.PAD_T - this.PAD_B;
    return this.PAD_T + (1 - value / this.yMax()) * plotH;
  }
}

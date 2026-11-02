// src/app/pages/dashboard/charts/donut-chart.component.ts
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface DonutArc extends DonutSegment {
  dash:    string;
  offset:  number;
  percent: number;
}

/** Grafica de pastel (donut) en SVG puro, sin dependencias externas. */
@Component({
  selector: 'app-donut-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './donut-chart.component.scss',
  template: `
    <div class="donut-wrap">
      <svg class="donut" viewBox="0 0 160 160" role="img" [attr.aria-label]="ariaLabel()">
        <circle class="donut-track" cx="80" cy="80" [attr.r]="radius" />
        @for (arc of arcs(); track arc.label) {
          <circle
            class="donut-arc"
            cx="80" cy="80"
            [attr.r]="radius"
            [attr.stroke]="arc.color"
            [attr.stroke-dasharray]="arc.dash"
            [attr.stroke-dashoffset]="arc.offset"
          >
            <title>{{ arc.label }}: {{ arc.value }} ({{ arc.percent }}%)</title>
          </circle>
        }
        <text class="donut-total" x="80" y="78" text-anchor="middle">{{ total() }}</text>
        <text class="donut-caption" x="80" y="98" text-anchor="middle">{{ centerLabel() }}</text>
      </svg>

      <ul class="donut-legend">
        @for (arc of arcs(); track arc.label) {
          <li>
            <span class="swatch" [style.background]="arc.color"></span>
            <span class="legend-label">{{ arc.label }}</span>
            <span class="legend-value">{{ arc.value }}</span>
            <span class="legend-pct">{{ arc.percent }}%</span>
          </li>
        }
      </ul>
    </div>
  `,
})
export class DonutChartComponent {
  readonly segments    = input.required<DonutSegment[]>();
  readonly centerLabel = input('Total');

  readonly radius = 62;
  private readonly circumference = 2 * Math.PI * this.radius;

  readonly total = computed(() => this.segments().reduce((s, x) => s + x.value, 0));

  readonly arcs = computed<DonutArc[]>(() => {
    const total = this.total();
    let acc = 0;
    return this.segments().map(seg => {
      const fraction = total > 0 ? seg.value / total : 0;
      const len = fraction * this.circumference;
      const arc: DonutArc = {
        ...seg,
        dash:    `${len} ${this.circumference - len}`,
        offset:  -acc,
        percent: Math.round(fraction * 100),
      };
      acc += len;
      return arc;
    });
  });

  readonly ariaLabel = computed(() =>
    this.arcs().map(a => `${a.label}: ${a.value} (${a.percent}%)`).join(', ')
  );
}

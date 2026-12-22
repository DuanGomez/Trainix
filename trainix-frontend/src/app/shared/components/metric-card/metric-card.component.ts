import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-metric-card',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <article class="metric" [class]="'metric metric--' + color()">
      <div class="metric__top">
        <p class="metric__label">{{ label() }}</p>
        <span class="metric__icon"><mat-icon>{{ icon() }}</mat-icon></span>
      </div>
      <p class="metric__value">{{ value() }}</p>
      @if (subtitle()) {
        <p class="metric__sub">{{ subtitle() }}</p>
      }
    </article>
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .metric {
      --c: var(--tx-text);
      --soft: var(--tx-surface-2);
      height: 100%;
      padding: 20px 22px;
      border-radius: 20px;
      background: var(--tx-surface);
      border: 1px solid var(--tx-line);
      position: relative;
      overflow: hidden;
      transition: transform .4s var(--dc-ease), border-color .4s ease;
    }
    .metric::before {
      content: ''; position: absolute; left: 22px; top: 0; width: 36px; height: 3px;
      border-radius: 0 0 3px 3px; background: var(--c);
    }
    .metric:hover { transform: translateY(-2px); border-color: var(--tx-line-strong); }
    .metric--green { --c: var(--tx-green); --soft: var(--tx-green-soft); }
    .metric--orange { --c: var(--tx-orange); --soft: var(--tx-orange-soft); }
    .metric--red { --c: var(--tx-red); --soft: var(--tx-red-soft); }
    .metric--blue { --c: var(--tx-blue); --soft: var(--tx-blue-soft); }
    .metric--yellow { --c: var(--tx-volt); --soft: var(--tx-yellow-soft); }
    .metric__top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
    .metric__label { margin: 8px 0 0; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: var(--tx-text-2); }
    .metric__icon {
      display: grid; place-items: center;
      width: 40px; height: 40px; flex-shrink: 0;
      border-radius: 12px;
      color: var(--c);
      background: var(--soft);
    }
    .metric__icon mat-icon { font-size: 21px; width: 21px; height: 21px; }
    .metric__value {
      margin: 14px 0 0;
      font-family: var(--tx-display);
      font-size: clamp(1.9rem, 2.2vw, 2.6rem);
      font-weight: 700;
      line-height: 1;
      color: var(--tx-text);
      white-space: nowrap;
    }
    @media (max-width: 480px) { .metric { padding: 18px 16px; } .metric__value { font-size: 1.55rem; } .metric__icon { width: 34px; height: 34px; } }
    .metric__sub { margin: 6px 0 0; font-size: 0.8rem; color: var(--tx-text-3); }
  `],
})
export class MetricCardComponent {
  label    = input.required<string>();
  value    = input.required<string | number>();
  icon     = input.required<string>();
  subtitle = input<string>('');
  color    = input<'yellow' | 'blue' | 'green' | 'orange' | 'red'>('yellow');
}

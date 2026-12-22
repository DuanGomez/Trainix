import { Component, computed, inject, OnInit } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { DashboardStore, ChartPoint, DashboardSummary } from './dashboard.store';
import { MetricCardComponent } from '../../shared/components/metric-card/metric-card.component';
import { AuthStore } from '../../core/auth/auth.store';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, MatIconModule, MatButtonModule, MatProgressSpinnerModule, MetricCardComponent],
  template: `
    @if (store.loading()) {
      <div class="center-spin"><mat-spinner diameter="48" /></div>
    } @else if (store.summary(); as s) {
      <!-- Banner del día: foto a sangre, saludo grande y aforo en vivo -->
      <section class="hero">
        <img class="hero__bg" src="photos/dashboard.webp" alt="" />
        <div class="hero__copy">
          <p class="hero__kicker"><i class="pulse"></i>{{ today }}</p>
          <h1 class="hero__title">Hola, <em>{{ firstName() }}</em></h1>
          <p class="hero__lead">Así va tu gimnasio hoy.</p>
          <div class="hero__actions">
            <a mat-flat-button color="primary" routerLink="/attendance"><mat-icon>login</mat-icon> Check-in rápido</a>
            <a mat-stroked-button routerLink="/members/new"><mat-icon>person_add</mat-icon> Nuevo cliente</a>
          </div>
        </div>

        <div class="gauge" [attr.aria-label]="(s.insideNow ?? 0) + ' de ' + (s.capacity ?? 80) + ' personas entrenando'">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="52" class="gauge__track" />
            <circle cx="60" cy="60" r="52" class="gauge__fill" [style.strokeDashoffset]="gaugeOffset(s)" />
          </svg>
          <div class="gauge__text">
            <strong>{{ s.insideNow ?? 0 }}</strong>
            <span>de {{ s.capacity ?? 80 }}</span>
          </div>
          <p class="gauge__label">Entrenando ahora</p>
        </div>

        <div class="hero__stats">
          <div><strong>{{ s.todayAttendance }}</strong><span>Entradas hoy</span></div>
          <div><strong>{{ short(s.todayRevenue) }}</strong><span>Ingresos hoy</span></div>
          <div><strong>{{ s.activeMembers }}</strong><span>Clientes activos</span></div>
        </div>
      </section>

      <!-- Métricas -->
      <div class="metrics">
        <app-metric-card label="Ingresos del mes" [value]="(s.monthRevenue | currency:'COP':'symbol-narrow':'1.0-0') ?? ''" icon="trending_up" color="yellow" />
        <app-metric-card label="Clientes activos" [value]="s.activeMembers" icon="group" [subtitle]="s.totalMembers + ' en total'" color="green" />
        <app-metric-card label="Por vencer" [value]="s.expiringMemberships" icon="event_busy" subtitle="Próximos 7 días" color="orange" />
        <app-metric-card label="Nuevos clientes" [value]="s.newMembersMonth" icon="person_add" subtitle="Este mes" color="blue" />
      </div>

      <div class="grid">
        <!-- Ingresos -->
        <section class="panel panel--wide">
          <header class="panel__head">
            <div>
              <p class="eyebrow">Ingresos · últimos 6 meses</p>
              <strong class="panel__total">{{ total(store.revenue()) | currency:'COP':'symbol-narrow':'1.0-0' }}</strong>
            </div>
            <span class="trend" [class.trend--down]="trend(store.revenue()) < 0">
              <mat-icon>{{ trend(store.revenue()) < 0 ? 'south_east' : 'north_east' }}</mat-icon>
              {{ trendLabel(store.revenue()) }} vs. mes anterior
            </span>
          </header>
          <div class="bars">
            @for (point of store.revenue(); track point.label; let last = $last) {
              <div class="bar" [class.bar--now]="last">
                <span class="bar__value">{{ short(point.value) }}</span>
                <div class="bar__track"><i [style.height.%]="barHeight(point.value, store.revenue())"></i></div>
                <span class="bar__label">{{ point.label }}</span>
              </div>
            }
          </div>
        </section>

        <!-- En vivo -->
        <section class="panel live">
          <header class="panel__head">
            <div>
              <p class="eyebrow"><i class="pulse"></i>En vivo</p>
              <strong class="panel__title">Últimas entradas</strong>
            </div>
            <a class="link" routerLink="/attendance/history">Ver todo</a>
          </header>
          @if (s.recentCheckins?.length) {
            <ul class="live__list">
              @for (c of s.recentCheckins; track c.at + c.name) {
                <li>
                  <span class="live__avatar">{{ initials(c.name) }}</span>
                  <span class="live__name">{{ c.name }}</span>
                  <span class="live__time" [class.is-in]="c.inside">{{ c.inside ? 'En sala' : 'Salió' }} · {{ time(c.at) }}</span>
                </li>
              }
            </ul>
          } @else {
            <p class="live__empty">Todavía no hay entradas hoy.</p>
          }
        </section>

        <!-- Asistencia -->
        <section class="panel panel--wide">
          <header class="panel__head">
            <div>
              <p class="eyebrow">Asistencia · últimos 7 días</p>
              <strong class="panel__total">{{ total(store.attendance()) }} <small>visitas</small></strong>
            </div>
          </header>
          <div class="bars bars--short">
            @for (point of store.attendance(); track point.label; let last = $last) {
              <div class="bar" [class.bar--now]="last">
                <span class="bar__value">{{ point.value }}</span>
                <div class="bar__track"><i [style.height.%]="barHeight(point.value, store.attendance())"></i></div>
                <span class="bar__label">{{ point.label }}</span>
              </div>
            }
          </div>
        </section>

        <!-- Accesos rápidos -->
        <section class="panel shortcuts">
          <p class="eyebrow">Accesos rápidos</p>
          @for (a of shortcuts; track a.route) {
            <a class="shortcut" [routerLink]="a.route">
              <span class="shortcut__icon"><mat-icon>{{ a.icon }}</mat-icon></span>
              <span class="shortcut__text"><strong>{{ a.label }}</strong><small>{{ a.hint }}</small></span>
              <mat-icon class="shortcut__arrow">arrow_forward</mat-icon>
            </a>
          }
        </section>
      </div>
    }
  `,
  styles: [`
    .center-spin { display: flex; justify-content: center; padding: 80px; }
    .pulse {
      display: inline-block; width: 8px; height: 8px; margin-right: 8px; vertical-align: 1px;
      border-radius: 50%; background: var(--tx-volt);
      box-shadow: 0 0 0 0 rgba(198, 244, 50, .6); animation: pulse 2s infinite;
    }
    @keyframes pulse { 70% { box-shadow: 0 0 0 9px rgba(198, 244, 50, 0); } 100% { box-shadow: 0 0 0 0 rgba(198, 244, 50, 0); } }
    .eyebrow {
      margin: 0; font-size: .72rem; font-weight: 600; letter-spacing: .14em;
      text-transform: uppercase; color: var(--tx-text-3);
    }

    /* Banner */
    .hero {
      position: relative;
      isolation: isolate;
      overflow: hidden;
      display: grid;
      grid-template-columns: 1fr auto;
      grid-template-areas: "copy gauge" "stats stats";
      gap: 28px 40px;
      padding: clamp(24px, 3.2vw, 44px);
      margin-bottom: 16px;
      border-radius: 28px;
      border: 1px solid var(--tx-line);
      background: var(--tx-surface);
    }
    .hero__bg {
      position: absolute; inset: 0; z-index: -2;
      width: 100%; height: 100%; object-fit: cover;
      filter: grayscale(.45) contrast(1.1) brightness(.75);
    }
    .hero::before {
      content: ''; position: absolute; inset: 0; z-index: -1;
      background:
        linear-gradient(90deg, rgba(11,12,14,.97) 0%, rgba(11,12,14,.86) 42%, rgba(11,12,14,.35) 100%),
        linear-gradient(0deg, rgba(11,12,14,.9) 0%, transparent 45%);
    }
    .hero__copy { grid-area: copy; align-self: center; }
    .hero__kicker { margin: 0 0 12px; font-size: .8rem; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--tx-text-2); }
    .hero__title {
      margin: 0;
      font-family: var(--tx-display);
      font-size: clamp(3rem, 7vw, 5.6rem);
      font-weight: 800;
      font-style: italic;
      text-transform: uppercase;
      letter-spacing: -.005em;
      line-height: .9;
    }
    .hero__title em { color: var(--tx-volt); font-style: italic; }
    .hero__lead { margin: 12px 0 0; color: var(--tx-text-2); font-size: 1.05rem; }
    .hero__actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }

    .gauge { grid-area: gauge; position: relative; width: 190px; align-self: center; text-align: center; }
    .gauge svg { width: 190px; height: 190px; transform: rotate(-90deg); }
    .gauge circle { fill: none; stroke-width: 9; }
    .gauge__track { stroke: rgba(255,255,255,.1); }
    .gauge__fill {
      stroke: var(--tx-volt); stroke-linecap: round;
      stroke-dasharray: 326.73; transition: stroke-dashoffset 1.2s var(--dc-ease-out);
      filter: drop-shadow(0 0 8px rgba(198,244,50,.55));
    }
    .gauge__text { position: absolute; top: 0; left: 0; width: 190px; height: 190px; display: grid; place-content: center; }
    .gauge__text strong { font-family: var(--tx-display); font-size: 4rem; font-weight: 800; line-height: .9; }
    .gauge__text span { font-size: .8rem; color: var(--tx-text-2); }
    .gauge__label { margin: 8px 0 0; font-size: .72rem; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--tx-text-2); }

    .hero__stats {
      grid-area: stats;
      display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
      border-top: 1px solid var(--tx-line-strong);
      padding-top: 22px;
    }
    .hero__stats div { display: flex; flex-direction: column; padding-right: 16px; }
    .hero__stats div + div { padding-left: 24px; border-left: 1px solid var(--tx-line); }
    .hero__stats strong { font-family: var(--tx-display); font-size: clamp(2rem, 3.4vw, 2.8rem); font-weight: 700; line-height: 1; }
    .hero__stats span { margin-top: 6px; font-size: .78rem; color: var(--tx-text-2); }

    /* Métricas */
    .metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin-bottom: 16px; }

    /* Paneles */
    .grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr); gap: 16px; }
    .panel { padding: 24px; border-radius: 24px; background: var(--tx-surface); border: 1px solid var(--tx-line); min-width: 0; }
    .panel--wide { display: flex; flex-direction: column; }
    .panel--wide .bars { flex: 1; min-height: 220px; }
    .panel--wide .bars--short { min-height: 170px; }
    .panel__head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
    .panel__total { display: block; margin-top: 6px; font-family: var(--tx-display); font-size: 2.4rem; font-weight: 700; line-height: 1; }
    .panel__total small { font-family: Inter, sans-serif; font-size: .85rem; color: var(--tx-text-3); font-weight: 500; }
    .panel__title { display: block; margin-top: 6px; font-family: var(--tx-display); font-size: 1.6rem; font-weight: 700; text-transform: uppercase; }
    .trend {
      display: inline-flex; align-items: center; gap: 4px; padding: 6px 12px 6px 8px;
      border-radius: 980px; font-size: .78rem; font-weight: 600; white-space: nowrap;
      color: var(--tx-volt); background: var(--tx-yellow-soft);
    }
    .trend mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .trend--down { color: var(--tx-red); background: var(--tx-red-soft); }
    .link { font-size: .82rem; font-weight: 600; color: var(--tx-volt); text-decoration: none; white-space: nowrap; }
    .link:hover { text-decoration: underline; }

    .bars { display: flex; align-items: stretch; gap: 12px; height: 220px; margin-top: 28px; }
    .bars--short { height: 170px; }
    .bar { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .bar__value { font-size: .72rem; font-weight: 600; color: var(--tx-text-3); white-space: nowrap; }
    .bar__track { flex: 1; width: 100%; display: flex; align-items: flex-end; }
    .bar__track i {
      display: block; width: 100%; min-height: 4px; border-radius: 8px;
      background: repeating-linear-gradient(-45deg, var(--tx-surface-3) 0 6px, #202328 6px 12px);
      transition: height .6s var(--dc-ease-out), background .3s ease;
    }
    .bar:hover .bar__track i { background: #33383e; }
    .bar--now .bar__track i { background: var(--tx-volt); box-shadow: 0 0 24px -4px rgba(198,244,50,.5); }
    .bar--now .bar__value { color: var(--tx-volt); }
    .bar__label { font-size: .7rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--tx-text-3); white-space: nowrap; }

    /* En vivo */
    .live__list { list-style: none; margin: 18px 0 0; padding: 0; display: flex; flex-direction: column; }
    .live__list li { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--tx-line); }
    .live__list li:last-child { border-bottom: 0; }
    .live__avatar {
      display: grid; place-items: center; width: 36px; height: 36px; flex-shrink: 0; border-radius: 50%;
      background: var(--tx-surface-3); font-size: .75rem; font-weight: 700; color: var(--tx-text);
    }
    .live__name { flex: 1; min-width: 0; font-size: .9rem; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .live__time { font-size: .74rem; color: var(--tx-text-3); white-space: nowrap; }
    .live__time.is-in { color: var(--tx-volt); }
    .live__empty { margin: 24px 0 0; color: var(--tx-text-3); font-size: .9rem; }

    /* Accesos rápidos */
    .shortcuts { display: flex; flex-direction: column; gap: 4px; }
    .shortcuts .eyebrow { margin-bottom: 10px; }
    .shortcut {
      display: flex; align-items: center; gap: 14px; padding: 10px 8px; margin: 0 -8px;
      border-radius: 14px; color: var(--tx-text); text-decoration: none;
      transition: background-color .2s ease;
    }
    .shortcut:hover { background: var(--tx-surface-2); }
    .shortcut__icon {
      display: grid; place-items: center; width: 40px; height: 40px; flex-shrink: 0;
      border-radius: 12px; background: var(--tx-surface-3); color: var(--tx-volt);
    }
    .shortcut__icon mat-icon { font-size: 20px; width: 20px; height: 20px; }
    .shortcut__text { display: flex; flex-direction: column; flex: 1; min-width: 0; }
    .shortcut__text strong { font-size: .92rem; font-weight: 600; }
    .shortcut__text small { color: var(--tx-text-3); font-size: .78rem; }
    .shortcut__arrow { color: var(--tx-text-3); font-size: 18px; width: 18px; height: 18px; transition: transform .3s var(--dc-ease); }
    .shortcut:hover .shortcut__arrow { transform: translateX(3px); color: var(--tx-volt); }

    @media (max-width: 1180px) { .metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 960px) { .grid { grid-template-columns: 1fr; } }
    @media (max-width: 700px) {
      .hero { grid-template-columns: 1fr; grid-template-areas: "copy" "gauge" "stats"; }
      .hero::before { background: linear-gradient(0deg, rgba(11,12,14,.97) 35%, rgba(11,12,14,.6) 100%); }
      .gauge { justify-self: start; display: grid; grid-template-columns: 110px 1fr; align-items: center; width: auto; gap: 16px; text-align: left; }
      .gauge svg, .gauge__text { width: 110px; height: 110px; }
      .gauge__text strong { font-size: 2.4rem; }
      .gauge__label { grid-column: 2; grid-row: 1; margin: 0; }
      .hero__stats div + div { padding-left: 14px; }
      .metrics { gap: 10px; }
      .bars { height: 170px; gap: 6px; }
      .panel { padding: 20px; }
    }
  `],
})
export class DashboardComponent implements OnInit {
  store = inject(DashboardStore);
  private auth = inject(AuthStore);

  firstName = computed(() => this.auth.currentUser()?.firstName ?? '');
  today = ((d) => d.charAt(0).toUpperCase() + d.slice(1))(
    new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }),
  );

  shortcuts = [
    { label: 'Nueva membresía', hint: 'Asignar un plan', icon: 'id_card', route: '/memberships/new' },
    { label: 'Registrar pago', hint: 'Efectivo, tarjeta o transferencia', icon: 'payments', route: '/payments/new' },
    { label: 'Caja', hint: 'Apertura y cierre', icon: 'point_of_sale', route: '/cash-register' },
    { label: 'Rutinas', hint: 'Planes de entrenamiento', icon: 'exercise', route: '/routines' },
  ];

  ngOnInit(): void { this.store.load(); }

  barHeight(value: number, points: ChartPoint[]): number {
    const max = Math.max(...points.map((p) => p.value), 1);
    return Math.max((value / max) * 100, 3);
  }

  total(points: ChartPoint[]): number {
    return points.reduce((sum, p) => sum + p.value, 0);
  }

  /** Porcentaje del aforo dibujado en el anillo (circunferencia ≈ 326.73). */
  gaugeOffset(s: DashboardSummary): number {
    const ratio = Math.min((s.insideNow ?? 0) / (s.capacity || 80), 1);
    return 326.73 * (1 - ratio);
  }

  /** Variación del último punto frente al anterior, en %. */
  trend(points: ChartPoint[]): number {
    if (points.length < 2) return 0;
    const prev = points[points.length - 2].value;
    const last = points[points.length - 1].value;
    return prev ? ((last - prev) / prev) * 100 : 0;
  }

  trendLabel(points: ChartPoint[]): string {
    const t = this.trend(points);
    return `${t >= 0 ? '+' : ''}${Math.round(t)}%`;
  }

  initials(name: string): string {
    return name.split(' ').slice(0, 2).map((p) => p[0] ?? '').join('').toUpperCase();
  }

  time(iso: string): string {
    return new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
  }

  /** 2376000 → "2,4M"; 95000 → "95k". */
  short(value: number): string {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace('.', ',')}M`;
    if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
    if (value === 0) return '$0';
    return String(value);
  }
}

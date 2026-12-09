import { computed, ref, type Ref } from 'vue';
import { offField } from '@/components/attendance/boxOfficeTeams';
import type { ChoiceOption } from '@/components/ui/choice';
import type { MatchAttendanceDto } from '@/types/attendance';
import { number, withoutFigures, type Figures } from './clubAttendance';

export type SummaryView = 'average' | 'total';
export interface SummaryCard { key: string; label: string; value: string | null; hint?: string; accent?: boolean }

/**
 * Las cifras de la temporada del equipo: los partidos jugados (y el de hoy) que van en la tabla, cuántos faltan por
 * apuntar o jugar, y el resumen (lo que va de temporada, de media o en total, o solo el partido elegido).
 */
export function useAttendanceSeason(
  homeMatches: Ref<MatchAttendanceDto[]>,
  picked: Ref<MatchAttendanceDto | null>,
  seasonLabel: Ref<string | null | undefined>,
  money: (cents: number) => string,
) {
  // --- La temporada: los jugados (y el de hoy) en la tabla; los que faltan, en el calendario ---
  const rows = computed(() => homeMatches.value.filter((m) => m.started || m.isToday || m.recorded));
  const recorded = computed(() => rows.value.filter((m) => m.recorded));
  const upcoming = computed(() => homeMatches.value.filter((m) => !m.started && !m.isToday && !offField(m)).length);
  const pendingPlayed = computed(() => rows.value.filter((m) => m.started && !m.recorded && !offField(m)).length);
  const seasonSummary = computed(() =>
    [
      `Temporada ${seasonLabel.value ?? 'actual'}: solo los partidos en casa, que son los de vuestra taquilla.`,
      pendingPlayed.value ? `${pendingPlayed.value} ${pendingPlayed.value === 1 ? 'partido jugado está' : 'partidos jugados están'} sin apuntar.` : '',
      upcoming.value ? `${upcoming.value} ${upcoming.value === 1 ? 'partido está' : 'partidos están'} por jugar.` : '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  // --- El resumen: lo que va de temporada (por partido apuntado o en total) o, con un partido elegido, solo ese partido ---
  const summaryView = ref<SummaryView>('average');
  const summaryOptions: ChoiceOption<SummaryView>[] = [
    { value: 'average', label: 'Media por partido', title: 'Lo que da de media cada partido apuntado' },
    { value: 'total', label: 'Total', title: 'Lo que suman los partidos apuntados' },
  ];

  const season = computed(() => {
    const count = recorded.value.length;
    const total: Figures = { people: 0, tickets: 0, free: 0, revenue: 0 };
    for (const m of recorded.value) {
      total.people += m.spectators ?? 0;
      total.tickets += m.ticketsSold;
      total.free += m.freeEntries;
      total.revenue += m.revenueCents;
    }
    const average = (value: number) => (count ? Math.round(value / count) : 0);
    const mean: Figures = { people: average(total.people), tickets: average(total.tickets), free: average(total.free), revenue: average(total.revenue) };
    return { count, total, mean };
  });

  const summaryCards = computed<SummaryCard[]>(() => {
    const { count, total, mean } = season.value;
    const m = picked.value;
    if (!m) {
      const byMatch = summaryView.value === 'average';
      // La cifra grande es la que se ha elegido; debajo, la otra.
      const pair = (key: keyof Figures, format: (value: number) => string) =>
        !count
          ? { value: null }
          : byMatch
            ? { value: format(mean[key]), hint: `${format(total[key])} en total` }
            : { value: format(total[key]), hint: `${format(mean[key])} de media por partido` };
      return [
        { key: 'matches', label: 'Partidos apuntados', value: number(count), hint: rows.value.length ? `de ${number(rows.value.length)} en casa ya jugados` : 'Ninguno jugado todavía', accent: true },
        { key: 'people', label: 'Personas', ...pair('people', number) },
        { key: 'tickets', label: 'Entradas vendidas', ...pair('tickets', number) },
        { key: 'revenue', label: 'Recaudación', ...pair('revenue', money) },
      ];
    }
    const missing = withoutFigures(m);
    // Para comparar, la media de la temporada; si este es el único apuntado, la media es él mismo y no se pone.
    const compare = (key: keyof Figures, format: (value: number) => string) =>
      missing ? missing : count > 1 ? `${format(mean[key])} de media en la temporada` : undefined;
    const own = (value: number, format: (value: number) => string) => (missing ? null : format(value));
    return [
      { key: 'free', label: 'Sin entrada', value: own(m.freeEntries, number), hint: compare('free', number) },
      { key: 'people', label: 'Personas', value: own(m.spectators ?? 0, number), hint: compare('people', number) },
      { key: 'tickets', label: 'Entradas vendidas', value: own(m.ticketsSold, number), hint: compare('tickets', number) },
      { key: 'revenue', label: 'Recaudación', value: own(m.revenueCents, money), hint: compare('revenue', money) },
    ];
  });

  return { rows, seasonSummary, summaryView, summaryOptions, season, summaryCards };
}

import { computed, ref, watch, type Ref } from 'vue';
import { useMediaQuery } from '@vueuse/core';
import { toDateKey } from '@/utils/format';
import { firstSelectable, fromDateKey, monthRange, monthTitle, sameMonth, shiftMonth } from './calendarMonth';

export type CalendarViewKey = 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay' | 'listWeek';

/** Lo que se usa de FullCalendar (su API): así no depende de sus tipos internos. */
export interface CalendarControl {
  changeView(view: string, date?: string | Date): void;
  gotoDate(date: string | Date): void;
  getDate(): Date;
}

/** Por debajo de este ancho de pantalla (el `sm` de Tailwind), el mes es el del móvil. */
const NARROW_QUERY = '(max-width: 639px)';

const todayKey = () => toDateKey(new Date());

/**
 * El mes de los calendarios en el móvil, como el del Calendario del iPhone: la rejilla del mes con un punto de color por
 * cosa (CalendarMonthGrid) y, debajo, lo del día que se toca. Lo de abajo lo pinta el propio FullCalendar en su vista
 * `listDay`, con las mismas fichas que la lista de la semana: mientras el mes del móvil está puesto, FullCalendar está en
 * esa vista en el día elegido y lo que dice de sus días (datesSet) no cuenta: el rango que se carga es el del mes.
 *
 * Con la pantalla ancha (o en Semana, Día y Lista), FullCalendar va como siempre. Al cambiar de una cosa a la otra (de
 * vista, o al girar el móvil) se conserva el día: el mes del móvil abre en el día que enseñaba FullCalendar y al salir
 * FullCalendar abre en el día elegido.
 */
export function useCompactMonth(view: Ref<CalendarViewKey>, api: () => CalendarControl | undefined, onRange: (range: { from: string; to: string }) => void) {
  const narrow = useMediaQuery(NARROW_QUERY);
  const active = computed(() => narrow.value && view.value === 'dayGridMonth');

  /** Un día cualquiera del mes que se ve, y el día elegido (el de la lista de abajo). */
  const month = ref(todayKey());
  const selected = ref(todayKey());

  const title = computed(() => monthTitle(month.value));
  const showingToday = computed(() => selected.value === todayKey());

  /** La vista con la que arranca FullCalendar: la lista del día si se abre en el mes del móvil. */
  const initialView = active.value ? 'listDay' : view.value;

  function select(day: string) {
    if (!sameMonth(day, month.value)) month.value = day;
    selected.value = day;
    api()?.gotoDate(fromDateKey(day));
  }

  function shift(delta: number) {
    month.value = shiftMonth(month.value, delta);
    select(firstSelectable(month.value, todayKey()));
  }

  const goToday = () => select(todayKey());

  /** Cambia de vista: entrar o salir del mes del móvil lo hace el vigilante de abajo; lo demás, FullCalendar. */
  function changeView(key: CalendarViewKey) {
    if (active.value || (narrow.value && key === 'dayGridMonth')) view.value = key;
    else api()?.changeView(key);
  }

  watch(active, (on) => {
    const calendar = api();
    if (on) {
      const day = toDateKey(calendar?.getDate() ?? new Date());
      month.value = day;
      selected.value = day;
      calendar?.changeView('listDay', fromDateKey(day));
    } else {
      calendar?.changeView(view.value, fromDateKey(selected.value));
    }
  });

  // Con el mes del móvil puesto, el padre carga el mes entero (para los puntos), no solo el día de la lista.
  watch(
    () => (active.value ? monthRange(month.value) : null),
    (range, previous) => {
      if (range && (range.from !== previous?.from || range.to !== previous?.to)) onRange(range);
    },
    { immediate: true },
  );

  return { active, month, selected, title, showingToday, initialView, select, shift, goToday, changeView };
}

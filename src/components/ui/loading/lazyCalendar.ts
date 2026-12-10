import { defineAsyncComponent, h, type AsyncComponentLoader, type Component } from 'vue';

// El hueco del alto del mes (o de la lista, en el móvil) que ocupa el calendario mientras llega su trozo: así la agenda
// no salta cuando aparece.
const CalendarSkeleton: Component = {
  name: 'CalendarSkeleton',
  render: () => h('div', { class: 'skeleton h-96 rounded-xl sm:h-[39.5rem]', role: 'status', 'aria-label': 'Cargando el calendario…' }),
};

/** Un calendario (FullCalendar) en su propio trozo, con su hueco desde el primer momento. */
export const lazyCalendar = <T extends Component>(loader: AsyncComponentLoader<T>): T =>
  defineAsyncComponent({ loader, loadingComponent: CalendarSkeleton, delay: 0 });

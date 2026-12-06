/**
 * La forma del esqueleto que ocupa el sitio de lo que va a llegar, para que la página no salte cuando llegan los datos:
 * - page: una página cualquiera (título y tarjetas);
 * - profile: una ficha (cabecera con foto, cifras y una lista);
 * - stats: estadísticas (casillas con cifras y gráficos);
 * - cards: tarjetas en rejilla (equipos, jugadas, planes);
 * - table: una tabla (clasificación, temporada, ventas);
 * - list: filas con foto o escudo (resultados de búsqueda, pases, jugadores, vídeos);
 * - matches: partidos, uno por fila (escudo y nombre de cada equipo, el marcador en medio);
 * - chart: solo el gráfico, dentro de una tarjeta que ya está a la vista;
 * - lines: unas líneas de texto, para huecos pequeños (una tarjeta, una ventana, un desplegable);
 * - mark: solo el logotipo y la etiqueta, para esperas que no son contenido (confirmar un pago).
 * Una forma que solo tiene un sitio (el formulario de los pases, el previsor de la portada) va en el hueco de
 * LoadingState, con piezas `.skeleton`.
 */
export type LoadingShape = 'page' | 'profile' | 'stats' | 'cards' | 'table' | 'list' | 'matches' | 'chart' | 'lines' | 'mark';

export type SkeletonShape = Exclude<LoadingShape, 'mark'>;

/** Cuántas filas, tarjetas o barras pinta cada forma si no se dice. */
export const DEFAULT_COUNT: Record<SkeletonShape, number> = {
  page: 4,
  profile: 4,
  stats: 10,
  cards: 6,
  table: 6,
  list: 5,
  matches: 6,
  chart: 10,
  lines: 3,
};

/** Formas pequeñas: el logotipo y la etiqueta van en pequeño. */
export const COMPACT_SHAPES: ReadonlySet<LoadingShape> = new Set(['lines', 'chart']);

/** Un ancho que cambia de una fila a otra (siempre el mismo para cada fila), para que no parezca una rejilla de ladrillos. */
export const rowWidth = (n: number, min: number, spread: number): string => `${min + ((n * 37) % spread)}%`;

/** Listas de referencia (competiciones, catálogo de clubes): cambian con la sincronización diaria, no al navegar. */
export const REFERENCE_CACHE_MS = 5 * 60_000;
// Pestañas que se abren y cierran (acta interna): volver a una en el mismo minuto no repite la petición. Cualquier
// escritura vacía la caché, así que lo propio que se cambie se ve enseguida.
export const TAB_CACHE_MS = 60_000;
/** Cálculos de una plantilla que comparten varias pestañas (estadísticas y comparador): cualquier cambio guardado los invalida. */
export const SQUAD_READ_CACHE_MS = 30_000;
// Páginas a las que se vuelve (ficha del equipo, la plantilla y sus partidos, la página del partido): al volver se pintan
// al momento con la respuesta anterior y se revalidan por detrás (useAsync con `revalidate`).
export const PAGE_STALE_MS = 5 * 60_000;

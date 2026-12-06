// Los tiempos de todo lo que dice «cargando» (el indicador de la página, la barra de arriba y su etiqueta), en un solo
// sitio para que todo vaya al mismo compás. El ritmo de las animaciones es --loader-breath (style.css).

/** Lo menos que se ve un indicador de carga una vez pintado: una respuesta rápida no lo hace parpadear. */
export const LOADER_MIN_MS = 500;

/** La etiqueta flotante de la barra («Guardando el acta…») solo sale si la espera pasa de esto. */
export const LOADER_CHIP_DELAY_MS = 400;

/** Desde aquí el indicador de la página avisa de que está tardando más de lo normal. */
export const LOADER_SLOW_MS = 6_000;

/**
 * Tope del indicador de la página: deja de esperar y ofrece volver a intentarlo. Las lecturas de la API se cortan antes,
 * a los 20 s (api/http.ts), con su propio aviso; esto es por si algo se queda colgado fuera de ellas.
 */
export const LOADER_GIVE_UP_MS = 25_000;

/** Lo que tarda el contenido en aparecer en el sitio del indicador. */
export const LOADER_REVEAL_MS = 280;

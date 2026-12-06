/** Quien pide menos movimiento en su sistema ve los cambios directos, sin animar (style.css hace lo mismo con el CSS). */
export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** La curva de las transiciones de la app: arranca rápido y frena con suavidad. */
export const EASE_OUT = 'cubic-bezier(0.2, 0, 0, 1)';

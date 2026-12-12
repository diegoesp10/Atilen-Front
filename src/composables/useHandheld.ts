import { useMediaQuery } from '@vueuse/core';

/**
 * Móvil o tablet: por ancho (lo que no llega a 1024 px) o por ser táctil hasta el ancho de un iPad Pro en horizontal
 * (1366 px). Con él, los apartados van en la barra de abajo y arriba quedan la marca, el buscador y los avisos.
 */
export const useHandheld = () => useMediaQuery('(max-width: 1023.98px), (pointer: coarse) and (max-width: 1366px)');

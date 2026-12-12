import type { useSort } from '@/composables/useSort';

interface BaseColumn {
  /** La cabecera. */
  label: string;
  /** El nombre cuando no hay cabecera («Ordenar por» y el rótulo de las fichas), si la palabra sola no basta: «Parte del club». */
  name?: string;
  /** Las cifras, a la derecha (en las fichas, todo a la izquierda). */
  align?: 'right';
  /** En la ficha, sin rótulo: el dato se explica solo (el nombre, una insignia, los botones). */
  bare?: boolean;
  /** En la ficha, seguido de los demás datos cortos en la misma línea; sin esto, en una línea para él. */
  inline?: boolean;
  /** Lo que se añade a sus celdas (en la ficha, los mínimos y el `whitespace-nowrap` no cuentan). */
  class?: string;
}

/** Columna que se ordena al pulsarla, con la clave de su `useSort`. */
export interface SortColumn<K extends string> extends BaseColumn {
  key: K;
  fixed?: false;
  /** Lo que significa la cabecera, al pasar el ratón. */
  title?: string;
  /** Cómo se lee su orden en «Ordenar por»: de la A a la Z o por fecha; sin esto, cifras. */
  kind?: 'text' | 'date';
}

/** Columna que no se ordena (los botones, un código): `hidden` deja su cabecera solo para el lector de pantalla. */
export interface FixedColumn<F extends string> extends BaseColumn {
  key: F;
  fixed: true;
  hidden?: boolean;
}

export type FitColumn<K extends string, F extends string = never> = SortColumn<K> | FixedColumn<F>;

/** El orden de una tabla: lo que devuelve `useSort`, entero. */
export type TableSort<T, K extends string> = ReturnType<typeof useSort<T, K>>;

/** Las formas de `FitTable`: tabla, tabla con menos relleno y, si tampoco cabe, una ficha por fila. */
export const tableSteps = [[], ['tight'], ['stacked']] as const;

import { sheetStatColumns } from '@/components/sheet/internalSheet';
import type { OfficialField, Row, RowGroup } from './sheetRows';

// Las mismas columnas que la tabla de solo lectura de la página del partido.
export const numericColumns = sheetStatColumns;
export type NumberKey = 'minutesPlayed' | (typeof numericColumns)[number]['key'];
export type SheetSortKey = 'player' | 'played' | 'dorsal' | 'started' | 'minutes' | 'yellowCards' | 'redCard' | 'rating' | (typeof numericColumns)[number]['key'];

// La fila de cada jugador cabe siempre en el ancho del acta (FitBox mide de verdad): primero la tabla con aire, luego
// apretada (tight) y, si ni así, una ficha por jugador con sus casillas en rejilla (stacked). FitBox da por buena una forma
// que se pasa como mucho un píxel (redondeos de subpíxel) y el navegador saca la barra de desplazamiento por mucho menos:
// con la tabla, la caja recorta ese píxel; con las fichas, que no se miden, se puede desplazar por si algo no cupiera.
export const fitSteps = [[], ['tight'], ['stacked']] as const;
export const noSpin = '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none';

/** Lo que reciben las dos formas del acta, la tabla (`SheetTable`) y las fichas (`SheetCards`). */
export interface SheetGridProps {
  /** Las filas por grupos. Son el borrador del acta que guarda la página: sus casillas lo editan directamente. */
  groups: RowGroup[];
  canEdit: boolean;
  /** El partido tiene convocatoria: quien no iba en ella lleva la marca «Fuera de la convocatoria». */
  hasCallUp: boolean;
  /** Ya está el acta oficial del partido (de ella salen los dorsales). */
  officialSheet: boolean;
  /** Casillas que ha puesto el acta oficial y aún no se han guardado, como `«jugador»:«campo»`. */
  officialChanged: ReadonlySet<string>;
  /** Por qué una línea de alguien que jugó no tiene nota: sin resultado todavía, o porque se calcula al guardar. */
  pendingRatingTitle: string;
  sortKey: SheetSortKey;
  sortDesc: boolean;
}

/** Lo que pintan igual la tabla y las fichas: el resaltado de lo que puso el acta oficial y el título del dorsal. */
export function useSheetCells(props: Pick<SheetGridProps, 'officialChanged' | 'officialSheet'>) {
  const officialMark = (row: Row, field: OfficialField) => props.officialChanged.has(`${row.squadPlayerId}:${field}`);
  /** Casilla que ha puesto el acta oficial y aún no se ha guardado. */
  const officialCell = (row: Row, field: OfficialField) => (officialMark(row, field) ? 'bg-accent-500/15' : '');
  const officialTitle = (row: Row, field: OfficialField) => (officialMark(row, field) ? 'Del acta oficial (sin guardar todavía)' : undefined);

  // El dorsal es el del acta oficial y no se escribe: sin ella, o si no sale en ella, no hay.
  function dorsalTitle(row: Row) {
    if (row.officialShirt !== null) return `Dorsal ${row.officialShirt} en el acta oficial: no se cambia a mano`;
    return props.officialSheet ? 'No sale en el acta oficial: sin dorsal' : 'El dorsal sale del acta oficial, que aún no está';
  }

  return { officialCell, officialTitle, dorsalTitle };
}

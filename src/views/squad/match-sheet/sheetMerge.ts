import type { MatchSheetEntryInput } from '@/types/api';
import { toEntry, type Row } from './sheetRows';

/** Una línea que este móvil ha cambiado: lo que quiere guardar y la versión de la línea sobre la que lo cambió. */
export interface LocalLine {
  base: string;
  entry: MatchSheetEntryInput;
}

/** Lo que se compara de una línea, en este orden y con su nombre para quien decide entre dos versiones. */
export const sheetFields = [
  ['played', 'Jugó'],
  ['started', 'Titular'],
  ['minutesPlayed', 'Minutos'],
  ['goals', 'Goles'],
  ['assists', 'Asistencias'],
  ['shots', 'Tiros'],
  ['shotsOnTarget', 'Tiros a puerta'],
  ['passesCompleted', 'Pases completados'],
  ['passesAttempted', 'Pases intentados'],
  ['ballLosses', 'Pérdidas'],
  ['recoveries', 'Recuperaciones'],
  ['clearances', 'Despejes'],
  ['keyPasses', 'Pases clave'],
  ['tackles', 'Entradas'],
  ['interceptions', 'Intercepciones'],
  ['saves', 'Paradas'],
  ['fouls', 'Faltas'],
  ['yellowCards', 'Amarillas'],
  ['redCard', 'Roja'],
  ['notes', 'Notas'],
] as const satisfies readonly (readonly [keyof MatchSheetEntryInput, string])[];

export type SheetField = (typeof sheetFields)[number][0];

const valueOf = (entry: MatchSheetEntryInput, field: SheetField) => entry[field] ?? (field === 'notes' ? null : 0);

// Sin «jugó», la línea no existe (al guardar se quita): los números que la fila conserve por si se vuelve a marcar no cuentan.
const fieldsOf = (a: MatchSheetEntryInput, b: MatchSheetEntryInput) =>
  sheetFields.filter(([field]) => (a.played && b.played) || field === 'played');

export const sameEntry = (a: MatchSheetEntryInput, b: MatchSheetEntryInput) =>
  a.squadPlayerId === b.squadPlayerId && fieldsOf(a, b).every(([field]) => valueOf(a, field) === valueOf(b, field));

/** Lo que las filas tienen distinto de lo guardado, con la versión sobre la que se escribió. */
export function localLines(rows: readonly Row[], saved: ReadonlyMap<string, Row>): LocalLine[] {
  return rows.flatMap((row) => {
    const entry = toEntry(row);
    const current = saved.get(row.squadPlayerId);
    return current && sameEntry(entry, toEntry(current)) ? [] : [{ base: row.version, entry }];
  });
}

/**
 * Las filas de lo guardado con lo cambiado en este móvil encima. Lo que ya está guardado tal cual deja de ser un cambio.
 * rebased: líneas que acaban de llegar al servidor desde este mismo móvil; lo que se escribió en ellas mientras se
 * enviaban sigue como cambio, pero sobre su versión nueva (no choca consigo mismo).
 */
export function withLocal(saved: readonly Row[], lines: readonly LocalLine[], rebased: ReadonlySet<string> = new Set()): Row[] {
  const byPlayer = new Map(lines.map((line) => [line.entry.squadPlayerId, line]));
  return saved.map((current) => {
    const line = byPlayer.get(current.squadPlayerId);
    if (!line || sameEntry(line.entry, toEntry(current))) return { ...current };
    const { baseVersion: _sent, ...entry } = line.entry;
    return { ...current, ...entry, version: rebased.has(current.squadPlayerId) ? current.version : line.base };
  });
}

/** Una línea que otro ha guardado después de que este móvil la empezara a cambiar: decide quien edita. */
export interface SheetConflict {
  row: Row;
  saved: Row;
  fields: { field: SheetField; label: string; mine: string; theirs: string }[];
}

const shown = (value: string | number | boolean | null) => (typeof value === 'boolean' ? (value ? 'Sí' : 'No') : value === null || value === '' ? '—' : String(value));

export function conflictsOf(rows: readonly Row[], saved: ReadonlyMap<string, Row>): SheetConflict[] {
  return rows.flatMap((row) => {
    const current = saved.get(row.squadPlayerId);
    if (!current || current.version === row.version) return [];
    const mine = toEntry(row);
    const theirs = toEntry(current);
    const fields = fieldsOf(mine, theirs)
      .filter(([field]) => valueOf(mine, field) !== valueOf(theirs, field))
      .map(([field, label]) => ({ field, label, mine: shown(valueOf(mine, field)), theirs: shown(valueOf(theirs, field)) }));
    return fields.length ? [{ row, saved: current, fields }] : [];
  });
}

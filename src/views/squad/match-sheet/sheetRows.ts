import type { MatchSheetDto, MatchSheetEntryInput, MatchSheetOfficialLineDto, Position, SquadPlayerDto, SuspensionBriefDto } from '@/types/api';
import { positionLabels } from '@/utils/format';

/** Una línea del acta interna tal como se edita en la tabla: lo que se guarda y lo que solo se enseña. */
export interface Row extends MatchSheetEntryInput {
  player: SquadPlayerDto;
  /** Nota calculada por la API al guardar (solo lectura). */
  rating: number | null;
  /** Sus acciones las puso el vídeo y aún no cuentan en la nota (solo lectura). */
  actionsFromVideo: boolean;
  /** Va en la convocatoria del partido. */
  called: boolean;
  /** Tenía línea guardada en el acta. */
  recorded: boolean;
  /** Sancionado para este partido (5.ª amarilla o expulsión en uno anterior): no puede salir como que jugó. */
  suspended: boolean;
  suspension: SuspensionBriefDto | null;
  /** Su dorsal en el acta oficial del partido (solo lectura: no se cambia a mano). */
  officialShirt: number | null;
  /** Lo que dice de él el acta oficial cerrada (solo para quien escribe el acta): con ello se precarga su línea. */
  official: MatchSheetOfficialLineDto | null;
  /** La versión de su línea sobre la que se está escribiendo («0», sin línea): va al guardar, para no pisar a otro. */
  version: string;
}

/** Un grupo de filas de la tabla (por posición, «De baja» o todas juntas, sin título). */
export interface RowGroup {
  key: string;
  label: string;
  rows: Row[];
}

const blank = (player: SquadPlayerDto): Row => ({
  player,
  squadPlayerId: player.id,
  played: false,
  started: false,
  minutesPlayed: 0,
  goals: 0,
  assists: 0,
  shots: 0,
  shotsOnTarget: 0,
  keyPasses: 0,
  tackles: 0,
  interceptions: 0,
  saves: 0,
  yellowCards: 0,
  redCard: false,
  fouls: 0,
  ballLosses: 0,
  recoveries: 0,
  passesCompleted: 0,
  passesAttempted: 0,
  clearances: 0,
  rating: null,
  actionsFromVideo: false,
  called: false,
  recorded: false,
  suspended: false,
  suspension: null,
  notes: null,
  officialShirt: null,
  official: null,
  version: '0',
});

export const fromSheet = (sheet: MatchSheetDto): Row[] =>
  sheet.entries.map(({ player, performance, calledUp, suspended, suspension, officialShirtNumber, official, version }) => ({
    ...(performance
      ? {
          ...blank(player),
          played: true,
          started: performance.started,
          minutesPlayed: performance.minutesPlayed,
          goals: performance.goals,
          assists: performance.assists,
          shots: performance.shots,
          shotsOnTarget: performance.shotsOnTarget,
          keyPasses: performance.keyPasses,
          tackles: performance.tackles,
          interceptions: performance.interceptions,
          saves: performance.saves,
          yellowCards: performance.yellowCards,
          redCard: performance.redCard,
          fouls: performance.fouls ?? 0,
          ballLosses: performance.ballLosses ?? 0,
          recoveries: performance.recoveries ?? 0,
          passesCompleted: performance.passesCompleted ?? 0,
          passesAttempted: performance.passesAttempted ?? 0,
          clearances: performance.clearances ?? 0,
          rating: performance.rating,
          actionsFromVideo: performance.actionsFromVideo ?? false,
          notes: performance.notes,
        }
      : blank(player)),
    called: calledUp ?? false,
    recorded: performance !== null,
    suspended: suspended ?? false,
    suspension: suspension ?? null,
    officialShirt: officialShirtNumber ?? performance?.matchShirtNumber ?? null,
    official: official ?? null,
    version: version ?? '0',
  }));

// Un sancionado no pudo jugar el partido de su sanción: no se le puede marcar. La línea que ya tuviera se conserva (la
// sanción pudo saberse después, con el acta oficial del partido anterior).
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
export const suspendedText = (row: Row) => `Sancionado para este partido${row.suspension ? ` (${lowerFirst(row.suspension.reason)})` : ''}`;
export const cannotPlay = (row: Row) => row.suspended && !row.recorded && !row.played;

export const toEntry = (row: Row): MatchSheetEntryInput => ({
  squadPlayerId: row.squadPlayerId,
  played: row.played,
  started: row.started,
  minutesPlayed: row.minutesPlayed,
  goals: row.goals,
  assists: row.assists,
  shots: row.shots,
  shotsOnTarget: row.shotsOnTarget,
  keyPasses: row.keyPasses,
  tackles: row.tackles,
  interceptions: row.interceptions,
  saves: row.saves,
  yellowCards: row.yellowCards,
  redCard: row.redCard,
  fouls: row.fouls ?? 0,
  ballLosses: row.ballLosses ?? 0,
  recoveries: row.recoveries ?? 0,
  passesCompleted: row.passesCompleted ?? 0,
  passesAttempted: row.passesAttempted ?? 0,
  clearances: row.clearances ?? 0,
  notes: row.notes?.trim() ? row.notes.trim() : null,
});

/** Al marcar «jugó» proponemos 90 minutos como titular; al desmarcar se conservan los valores por si se vuelve a marcar. */
export function onPlayedChange(row: Row) {
  if (row.played && row.minutesPlayed === 0) {
    row.minutesPlayed = 90;
    row.started = true;
  }
}

export const hasNote = (row: Row) => !!row.notes?.trim();

// Lo que el acta oficial cerrada dice de cada uno: con ello se precarga o se completa su línea (ver useOfficialFill).
export type OfficialField = 'played' | 'started' | 'minutesPlayed' | 'goals' | 'yellowCards' | 'redCard';
export const officialFields: OfficialField[] = ['played', 'started', 'minutesPlayed', 'goals', 'yellowCards', 'redCard'];
export const officialValues = (o: MatchSheetOfficialLineDto): Pick<Row, OfficialField> =>
  ({ played: true, started: o.started, minutesPlayed: o.minutesPlayed, goals: o.goals, yellowCards: o.yellowCards, redCard: o.redCard });
export const differsFromOfficial = (row: Row) =>
  !!row.official && !cannotPlay(row) && officialFields.some((field) => row[field] !== officialValues(row.official!)[field]);

// Como en la plantilla y la convocatoria: porteros, defensas, centrocampistas y delanteros, y al final los que no tienen posición.
const positionOrder: (Position | null)[] = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward', null];
// Quien causó baja después del partido sigue en el acta (lo jugó), en su último grupo «De baja».
const isLeftRow = (r: Row) => r.player.status !== 'Active';
export function grouped(list: Row[], byPosition: boolean): RowGroup[] {
  const current = list.filter((r) => !isLeftRow(r));
  const left = list.filter(isLeftRow);
  const groups = !byPosition
    ? current.length > 0 || left.length === 0 ? [{ key: 'all', label: '', rows: current }] : []
    : positionOrder
      .map((p) => ({ key: p ?? 'none', label: p ? `${positionLabels[p]}s` : 'Sin posición', rows: current.filter((r) => r.player.position === p) }))
      .filter((g) => g.rows.length > 0);
  return left.length > 0 ? [...groups, { key: 'left', label: 'De baja', rows: left }] : groups;
}

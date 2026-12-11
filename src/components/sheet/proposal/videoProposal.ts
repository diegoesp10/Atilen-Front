import type { MomentKind } from '@/components/sheet/videoMoments';
import type {
  TeamMatchStatsDto,
  VideoAnalysisPartDto,
  VideoAnalysisPlayerDto,
  VideoAnalysisState,
  VideoPossessionConfidence,
  VideoTeamField,
} from '@/types/api';

// Lo que no depende del estado de «Del vídeo» (VideoProposalPanel): textos, formatos y las cuentas de la propuesta.

/** Jugadores que se enseñan de primeras (y de cuántos en cuántos más) cuando no están identificados por el dorsal. */
export const PAGE = 8;

/** Lo que vuelca la propuesta: datos de equipo, líneas de jugador, asignados sin cambios y líneas que salen del acta oficial. */
export interface AppliedSummary { team: number; lines: number; untouched: number; fromSheet: number }

export const waitingStates: VideoAnalysisState[] = ['WaitingForVideo', 'Pending', 'Running'];

export const stateLabels: Record<VideoAnalysisState, string> = {
  NotRequested: 'Sin analizar',
  WaitingForVideo: 'Esperando al vídeo',
  Pending: 'En cola',
  Running: 'Analizando',
  Ready: 'Listo',
  Failed: 'Fallido',
  Cancelled: 'Cancelado',
  Paused: 'En pausa',
};
export const stateTones: Record<VideoAnalysisState, 'green' | 'amber' | 'red' | 'blue' | 'slate'> = {
  NotRequested: 'slate',
  WaitingForVideo: 'slate',
  Pending: 'amber',
  Running: 'blue',
  Ready: 'green',
  Failed: 'red',
  Cancelled: 'slate',
  Paused: 'amber',
};

export const percent = (value: number) => value.toLocaleString('es-ES', { maximumFractionDigits: 1 });
/** % del tramo con balón visto o interpolado (lo que el analizador usó para la posesión); null en análisis anteriores. */
export const ballKnownPct = (part: VideoAnalysisPartDto) => part.teams.find((t) => t.possessionBallPct !== null)?.possessionBallPct ?? null;
export const confidenceLabels: Record<VideoPossessionConfidence, string> = { Low: 'confianza baja: no se vuelca', Medium: 'confianza media', High: 'confianza alta' };
export const metres = (value: number) => value.toLocaleString('es-ES', { maximumFractionDigits: 1 });
export const teamLetter = (index: number) => (index === 0 ? 'A' : 'B');
// Con el acta oficial, el analizador sabe de qué lado es cada equipo por los dorsales y cruza los nombres con ese lado:
// tu equipo es el de tu lado y no se elige. El otro es el rival: cuenta para los datos de equipo, nunca para tu plantilla.
export function teamFixed(part: VideoAnalysisPartDto): boolean {
  return part.identified && part.suggestedOurTeam !== null;
}
export const sideLabels = { Home: 'local', Away: 'visitante' } as const;
/** Minutos con jugadores de nuestro equipo a la vista sin identificar (no cuentan para nadie, sí para el equipo). */
export const unidentifiedMinutes = (part: VideoAnalysisPartDto, team: number | null | undefined) =>
  Math.round((part.unidentifiedSeconds?.[String(team)] ?? 0) / 60);
/** Por debajo de esto, la mayoría de lo que se leyó en su espalda no era ese número: que lo mire el técnico. */
export const DOUBTFUL_SHIRT = 0.3;

/** Cuánto va a tardar: unos dos tercios de lo que dura el vídeo (Ojeador 2.4.0 con una RTX 5070 Ti, 60 minutos para un partido de 96). */
const ANALYSIS_SHARE_OF_VIDEO = 2 / 3;
export const duration = (part: VideoAnalysisPartDto) =>
  part.durationSeconds
    ? `unos ${Math.max(1, Math.round((part.durationSeconds * ANALYSIS_SHARE_OF_VIDEO) / 60))} minutos`
    : 'unos dos tercios de lo que dura el vídeo';

/** Lo asignado al volcar la última vez o, si no, la ficha que propone el acta oficial por el dorsal (solo en nuestro equipo). */
export function proposedAssignments(part: VideoAnalysisPartDto, team: number | null): Record<number, string | null> {
  return Object.fromEntries(part.players
    .filter((p) => p.team === team)
    .map((p) => [p.tracklet, p.squadPlayerId ?? p.suggestedSquadPlayerId] as const)
    .filter(([, id]) => !!id));
}

// --- Datos de equipo: lo que propone el vídeo (sumadas sus partes) frente a lo que hay en el acta ---

export interface TeamRow {
  field: VideoTeamField;
  label: string;
  video: [number | null, number | null];
  current: [number | null, number | null];
  /** Por qué no se propone, cuando el vídeo sí tiene el dato pero no se vuelca (la posesión de confianza baja). */
  note?: string;
  /** Con qué filtro se ve en el vídeo (la posesión no es una acción). */
  kind?: MomentKind;
}

/** Las filas de «Datos del equipo» de las partes en las que ya se ha elegido equipo (`ourTeam`), frente al acta (`stats`). */
export function teamRowsOf(chosen: VideoAnalysisPartDto[], ourTeam: Record<string, number | null>, stats: TeamMatchStatsDto | null): TeamRow[] {
  if (chosen.length === 0) return [];

  const mine = (part: VideoAnalysisPartDto) => part.teams.find((t) => t.index === ourTeam[part.videoId]);
  const theirs = (part: VideoAnalysisPartDto) => part.teams.find((t) => t.index !== ourTeam[part.videoId]);
  type Counter = 'shots' | 'shotsOnTarget' | 'corners' | 'throwIns' | 'goalKicks' | 'fouls' | 'offsides';
  const sum = (side: typeof mine, key: Counter) => chosen.reduce((total, part) => total + (side(part)?.[key] ?? 0), 0);

  // La posesión de las dos partes, ponderada por lo que se analizó de cada una (como hace la API al volcar). La de
  // confianza baja (el balón se vio poco) se enseña en la tarjeta del equipo, pero no se vuelca: queda fuera.
  const weighted = chosen
    .filter((part) => mine(part)?.possessionConfidence !== 'Low')
    .map((part) => ({ value: mine(part)?.possessionPct ?? null, weight: Math.max(1, part.quality?.analyzedSeconds ?? 0) }))
    .filter((p): p is { value: number; weight: number } => p.value !== null);
  const possession = weighted.length
    ? Math.round(weighted.reduce((total, p) => total + p.value * p.weight, 0) / weighted.reduce((total, p) => total + p.weight, 0))
    : null;
  const retained = chosen.filter((part) => mine(part)?.possessionConfidence === 'Low' && mine(part)?.possessionPct !== null);
  const retainedNote = possession === null && retained.length > 0
    ? `Retenida: confianza baja (balón en el ${percent(Math.min(...retained.map((part) => mine(part)?.possessionBallPct ?? 0)))} % del tramo)`
    : undefined;

  const s = stats;
  const counter = (field: VideoTeamField, label: string, key: Counter, mineNow: number | undefined, theirsNow: number | undefined): TeamRow =>
    ({ field, label, video: [sum(mine, key), sum(theirs, key)], current: [mineNow ?? null, theirsNow ?? null], kind: key });

  return [
    {
      field: 'Possession',
      label: 'Posesión (%)',
      video: [possession, possession === null ? null : 100 - possession],
      current: [s?.possessionPct ?? null, s?.possessionPct == null ? null : 100 - s.possessionPct],
      note: retainedNote,
    },
    counter('Shots', 'Tiros', 'shots', s?.shotsFor, s?.shotsAgainst),
    counter('ShotsOnTarget', 'Tiros a puerta', 'shotsOnTarget', s?.shotsOnTargetFor, s?.shotsOnTargetAgainst),
    counter('Corners', 'Córners', 'corners', s?.cornersFor, s?.cornersAgainst),
    counter('ThrowIns', 'Saques de banda', 'throwIns', s?.throwInsFor, s?.throwInsAgainst),
    counter('GoalKicks', 'Saques de puerta', 'goalKicks', s?.goalKicksFor, s?.goalKicksAgainst),
    // Las que comete el rival son las que recibimos; y sus fueras de juego, los que le pitan a él.
    counter('Fouls', 'Faltas cometidas', 'fouls', s?.foulsCommitted, s?.foulsReceived),
    counter('Offsides', 'Fueras de juego', 'offsides', s?.offsidesFor, s?.offsidesAgainst),
  ];
}

/** Un cero (o la posesión sin dato) no es una propuesta: el vídeo no vio nada. */
export const proposes = (row: TeamRow) => (row.field === 'Possession' ? row.video[0] !== null : row.video.some((v) => (v ?? 0) > 0));
/** El acta ya tiene apuntado otro valor en lo que el vídeo cambiaría (solo cuenta el lado del equipo en la posesión). */
export const overwrites = (row: TeamRow) =>
  (row.field === 'Possession' ? [0] : [0, 1]).some((i) => {
    const had = row.current[i] ?? 0;
    const video = row.video[i] ?? 0;
    return video !== 0 && had !== 0 && had !== video;
  });
/** Lo que ya coincide con el acta no hace falta volcarlo. */
export const sameAsSheet = (row: TeamRow) =>
  (row.field === 'Possession' ? [0] : [0, 1]).every((i) => (row.video[i] ?? 0) === 0 || (row.video[i] ?? 0) === (row.current[i] ?? 0));

/** Lo que el técnico ha marcado o desmarcado a mano en «Datos del equipo». */
export type TickedFields = Partial<Record<VideoTeamField, boolean>>;
/** Marcado por defecto lo que rellena un hueco; lo que pisaría un dato del acta se deja para que lo decida el técnico. */
export const isTicked = (row: TeamRow, ticked: TickedFields) => proposes(row) && !sameAsSheet(row) && (ticked[row.field] ?? !overwrites(row));

/** Qué pasaría con el dato del acta al volcar la fila: no hay propuesta, ya coincide, lo cambia o rellena el hueco. */
export type RowOutcome = 'unseen' | 'same' | 'overwrites' | 'fills';
export const outcomeOf = (row: TeamRow): RowOutcome =>
  !proposes(row) ? 'unseen' : sameAsSheet(row) ? 'same' : overwrites(row) ? 'overwrites' : 'fills';

// --- Jugadores seguidos ---

export const hasActions = (a: VideoAnalysisPlayerDto['proposal']) =>
  a.shots > 0 || a.goals > 0 || a.saves > 0 || a.recoveries > 0 || a.ballLosses > 0 || a.passesAttempted > 0 || (a.fouls ?? 0) > 0;

/** Los del equipo elegido: identificados, por dorsal; si no, primero los que traen algo para el acta y los que más se ha visto. */
export function playersOf(part: VideoAnalysisPartDto, team: number | null | undefined): VideoAnalysisPlayerDto[] {
  const mine = part.players.filter((p) => p.team === team);
  if (part.identified) return mine.sort((a, b) => (a.shirtNumber ?? 100) - (b.shirtNumber ?? 100) || a.tracklet - b.tracklet);
  return mine.sort((a, b) => Number(hasActions(b.proposal)) - Number(hasActions(a.proposal)) || b.minutesVisible - a.minutesVisible || a.tracklet - b.tracklet);
}
export const samplesOf = (part: VideoAnalysisPartDto, team: number) =>
  part.players.filter((p) => p.team === team && p.cropUrl).sort((a, b) => b.minutesVisible - a.minutesVisible).slice(0, 4);

export interface ActionBit {
  kind: MomentKind;
  text: string;
  /** Cuántas tienen su segundo en el vídeo (0: no se pueden ver; p. ej., un análisis anterior a Ojeador 2.1.2). */
  moments: number;
}

/** Las acciones del jugador en palabras («3/4 pases»), cada una con el filtro con el que se ve en el vídeo. */
export function actionBits(player: VideoAnalysisPlayerDto): ActionBit[] {
  const a = player.proposal;
  const m = player.moments;
  const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
  const bits: (ActionBit | false)[] = [
    a.shots > 0 && {
      kind: 'shots',
      text: `${plural(a.shots, 'tiro', 'tiros')}${a.shotsOnTarget > 0 ? ` (${a.shotsOnTarget} a puerta)` : ''}`,
      moments: m?.shots.length ?? 0,
    },
    a.goals > 0 && { kind: 'goals', text: plural(a.goals, 'gol', 'goles'), moments: m?.goals.length ?? 0 },
    a.passesAttempted > 0 && {
      kind: 'passes',
      text: `${a.passesCompleted}/${a.passesAttempted} pases`,
      moments: (m?.passesCompleted.length ?? 0) + (m?.passesFailed.length ?? 0),
    },
    a.recoveries > 0 && { kind: 'recoveries', text: plural(a.recoveries, 'recuperación', 'recuperaciones'), moments: m?.recoveries.length ?? 0 },
    a.ballLosses > 0 && { kind: 'ballLosses', text: plural(a.ballLosses, 'pérdida', 'pérdidas'), moments: m?.ballLosses.length ?? 0 },
    a.saves > 0 && { kind: 'saves', text: plural(a.saves, 'parada', 'paradas'), moments: m?.saves.length ?? 0 },
    (a.distributions ?? 0) > 0 && { kind: 'distributions', text: plural(a.distributions, 'saque', 'saques'), moments: m?.distributions?.length ?? 0 },
    (a.fouls ?? 0) > 0 && { kind: 'fouls', text: plural(a.fouls, 'falta cometida', 'faltas cometidas'), moments: m?.fouls.length ?? 0 },
    (a.foulsReceived ?? 0) > 0 && {
      kind: 'foulsReceived',
      text: plural(a.foulsReceived, 'falta recibida', 'faltas recibidas'),
      moments: m?.foulsReceived.length ?? 0,
    },
    (a.offsides ?? 0) > 0 && { kind: 'offsides', text: plural(a.offsides, 'fuera de juego', 'fueras de juego'), moments: m?.offsides.length ?? 0 },
  ];
  return bits.filter((bit): bit is ActionBit => !!bit);
}

export const playerTitle = (part: VideoAnalysisPartDto, player: VideoAnalysisPlayerDto) =>
  part.identified ? `Dorsal ${player.shirtNumber}${player.sheetName ? ` · ${player.sheetName}` : ''}` : `Seguido n.º ${player.tracklet}`;

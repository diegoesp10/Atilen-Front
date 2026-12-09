import type { TeamSwitcherOption } from '@/components/teams/TeamSwitcher.vue';
import type { ClubAttendanceTeamDto, MatchAttendanceDto } from '@/types/attendance';

// La taquilla va por equipos: los que cubre la licencia del club. Aquí, qué equipo se elige al entrar y lo que dice de
// cada uno el selector. '' es «todo el club» (solo con más de un equipo).

/** En la dirección, `equipo=todos` es todo el club. */
export const ALL_TEAMS_QUERY = 'todos';

export const offField = (m: MatchAttendanceDto) => m.match.status === 'Cancelled' || m.match.status === 'Postponed';

export interface TeamBoxOffice {
  /** Partidos en casa de la temporada (de liga y propios). */
  home: number;
  /** Por jugar, sin contar el de hoy. */
  upcoming: number;
  /** Jugados sin apuntar. */
  pending: number;
  recorded: number;
  /** Con la taquilla abierta ahora. */
  open: boolean;
  /** Juega hoy en casa y no está apuntado todavía. */
  today: boolean;
}

export function teamBoxOffice(matches: readonly MatchAttendanceDto[]): TeamBoxOffice {
  return {
    home: matches.length,
    upcoming: matches.filter((m) => !m.started && !m.isToday && !offField(m)).length,
    pending: matches.filter((m) => m.started && !m.recorded && !offField(m)).length,
    recorded: matches.filter((m) => m.recorded).length,
    open: matches.some((m) => m.isOpen),
    today: matches.some((m) => m.isToday && !m.recorded && !offField(m)),
  };
}

/** Lo más urgente de un equipo, para su pastilla: abierta, hoy en casa o los que faltan por apuntar. */
export function teamStatus(box: TeamBoxOffice): TeamSwitcherOption['status'] {
  if (box.open) return { label: 'Abierta', tone: 'green', live: true };
  if (box.today) return { label: 'Hoy en casa', tone: 'blue' };
  if (box.pending) return { label: `${box.pending} sin apuntar`, tone: 'amber' };
  return null;
}

const byTeam = (matches: readonly MatchAttendanceDto[], teamId: string) => matches.filter((m) => m.teamId === teamId);

/** Las opciones del selector: todo el club (con más de un equipo) y cada equipo con su liga y su estado. */
export function teamOptions(teams: readonly ClubAttendanceTeamDto[], matches: readonly MatchAttendanceDto[], seasonLabel: string | null): TeamSwitcherOption[] {
  const season = `Temporada ${seasonLabel ?? 'actual'}`;
  const options: TeamSwitcherOption[] = teams.map((t) => ({
    id: t.teamId,
    name: t.teamName,
    shortName: t.shortName,
    crestUrl: t.crestUrl,
    caption: `${t.competitionName ?? 'Sin liga esta temporada'} · ${season}`,
    status: teamStatus(teamBoxOffice(byTeam(matches, t.teamId))),
  }));
  if (teams.length < 2) return options;
  return [
    { id: null, name: 'Todo el club', icon: 'layer-group', caption: `${teams.length} equipos · ${season}`, status: teamStatus(teamBoxOffice(matches)) },
    ...options,
  ];
}

/**
 * El equipo con el que se abre la taquilla: el de la dirección (o todo el club), el del partido que llega en la dirección
 * (al volver de la taquilla en directo), el que tiene la taquilla abierta o juega hoy en casa y, si no, el primero (el
 * primer equipo del club).
 */
export function initialTeam(
  teams: readonly ClubAttendanceTeamDto[],
  matches: readonly MatchAttendanceDto[],
  asked: { team?: unknown; match?: unknown } = {},
): string {
  if (teams.length === 0) return '';
  if (teams.length > 1 && asked.team === ALL_TEAMS_QUERY) return '';
  if (typeof asked.team === 'string' && teams.some((t) => t.teamId === asked.team)) return asked.team;
  const fromMatch = typeof asked.match === 'string' ? matches.find((m) => m.matchId === asked.match) : undefined;
  if (fromMatch) return fromMatch.teamId;
  const busy = matches.find((m) => m.isOpen) ?? matches.find((m) => m.isToday && !offField(m));
  return busy?.teamId ?? teams[0]!.teamId;
}

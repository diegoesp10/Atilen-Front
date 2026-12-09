import type { AppointmentDto, ClubTeamDto } from '@/types/api';

/** Los nombramientos de un equipo del club, con lo que hace falta para su cabecera en la tabla. */
export interface AppointmentTeamGroup {
  teamId: string;
  teamName: string;
  teamShortName: string | null;
  crestUrl: string | null;
  /** Competición y temporada en curso; null si no se sabe. */
  subtitle: string | null;
  /** Se puede nombrar a alguien: es del club y tiene temporada en curso. */
  canAppoint: boolean;
  /** Ya no es del club: sus nombramientos quedan como historial. */
  former: boolean;
  /** Vigentes (canjeados y en fecha) y por canjear. */
  active: number;
  pending: number;
  rows: AppointmentDto[];
}

/**
 * El cuerpo técnico de cada equipo: los nombramientos agrupados por su equipo, en el orden de «Equipos del club» (el
 * primer equipo y después sus filiales y categorías inferiores) y conservando dentro de cada uno el orden que traen (el
 * de la tabla). Salen todos los equipos del club, también los que aún no tienen a nadie, para nombrarlo desde ahí; los
 * equipos que ya no son del club, al final y por nombre, solo si tienen nombramientos.
 */
export function groupAppointmentsByTeam(rows: readonly AppointmentDto[], teams: readonly ClubTeamDto[]): AppointmentTeamGroup[] {
  const groups = new Map<string, AppointmentTeamGroup>(
    teams.map((team) => [
      team.teamId,
      {
        teamId: team.teamId,
        teamName: team.teamName,
        teamShortName: team.teamShortName,
        crestUrl: team.teamCrestUrl,
        subtitle: [team.competitionName, team.seasonLabel].filter(Boolean).join(' · ') || null,
        canAppoint: !!team.seasonId,
        former: false,
        active: 0,
        pending: 0,
        rows: [],
      },
    ]),
  );
  const former: AppointmentTeamGroup[] = [];

  for (const row of rows) {
    let group = groups.get(row.teamId);
    if (!group) {
      group = { teamId: row.teamId, teamName: row.teamName, teamShortName: null, crestUrl: null, subtitle: null, canAppoint: false, former: true, active: 0, pending: 0, rows: [] };
      groups.set(row.teamId, group);
      former.push(group);
    }
    group.rows.push(row);
    if (row.status === 'Active') group.active++;
    else if (row.status === 'Pending') group.pending++;
  }

  const own = teams.map((team) => groups.get(team.teamId)!);
  return [...own, ...former.sort((a, b) => a.teamName.localeCompare(b.teamName, 'es'))];
}

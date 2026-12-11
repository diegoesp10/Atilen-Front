import type { ClubTeamDto, PreviewTeamAccuracyDto } from '@/types/api';

/** Un equipo que se puede elegir en «Aciertos de la previa»: con sus aciertos o, si aún no ha jugado, sin ellos. */
export interface PreviewTeamChoice {
  key: string;
  teamId: string;
  label: string;
  hint: string | null;
  crestUrl: string | null;
  entry: PreviewTeamAccuracyDto | null;
}

export const previewTeamKey = (entry: PreviewTeamAccuracyDto) => `${entry.team.id}:${entry.competitionId}`;

/**
 * Los equipos del selector de «Aciertos de la previa». Para el club, todos los que lleva, en el orden de «Equipos del
 * club» (los que aún no han jugado, también: se eligen y dicen que todavía no hay aciertos); un equipo en dos ligas sale
 * una vez por liga. Para el técnico o el jugador (sin `clubTeams`), los que tienen partidos jugados.
 */
export function previewTeamChoices(entries: readonly PreviewTeamAccuracyDto[], clubTeams: readonly ClubTeamDto[] = []): PreviewTeamChoice[] {
  const fromEntry = (entry: PreviewTeamAccuracyDto): PreviewTeamChoice => ({
    key: previewTeamKey(entry),
    teamId: entry.team.id,
    label: entry.team.name,
    hint: entry.competitionName,
    crestUrl: entry.team.crestUrl,
    entry,
  });
  if (clubTeams.length === 0) return entries.map(fromEntry);

  const choices: PreviewTeamChoice[] = [];
  for (const team of clubTeams) {
    const own = entries.filter((e) => e.team.id === team.teamId);
    if (own.length > 0) choices.push(...own.map(fromEntry));
    else {
      choices.push({
        key: `${team.teamId}:${team.competitionId ?? ''}`,
        teamId: team.teamId,
        label: team.teamName,
        hint: team.competitionName,
        crestUrl: team.teamCrestUrl,
        entry: null,
      });
    }
  }
  // Lo que llegue de un equipo que ya no está en la lista del club, al final: no se pierde.
  const listed = new Set(clubTeams.map((t) => t.teamId));
  choices.push(...entries.filter((e) => !listed.has(e.team.id)).map(fromEntry));
  return choices;
}

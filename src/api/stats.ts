import { http } from './http';
import type {
  LeaguePredictionDto,
  LeaguePredictionEvolutionDto,
  LeagueTableDto,
  PreviewAccuracyDto,
} from '@/types/api';

export const statsApi = {
  // Previsor de resultados: público, va sin token.
  prediction: (competitionId: string, matchday?: number | null) =>
    http<LeaguePredictionDto>(`/api/league/predictions?competitionId=${competitionId}${matchday ? `&matchday=${matchday}` : ''}`, { anonymous: true }),
  predictionEvolution: (competitionId: string) =>
    http<LeaguePredictionEvolutionDto>(`/api/league/predictions/evolution?competitionId=${competitionId}`, { anonymous: true, silent: true }),
  // Aciertos de la previa: público, va sin token. Con una liga, también su cuenta y los partidos de una jornada; con
  // equipos (los tuyos), lo de cada uno jornada a jornada.
  previewAccuracy: (competitionId?: string | null, matchday?: number | null, teamIds: readonly string[] = []) => {
    const query = new URLSearchParams();
    if (competitionId) query.set('competitionId', competitionId);
    if (matchday) query.set('matchday', String(matchday));
    for (const id of teamIds) query.append('teamId', id);
    const search = query.toString();
    return http<PreviewAccuracyDto>(`/api/league/preview-accuracy${search ? `?${search}` : ''}`, { anonymous: true, cacheMs: 120_000 });
  },
  leagueTable: (competitionId?: string | null) =>
    http<LeagueTableDto>(competitionId ? `/api/league/table?competitionId=${encodeURIComponent(competitionId)}` : '/api/league/table'),
};

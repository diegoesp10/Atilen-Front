import { http, httpBlob } from './http';
import { PAGE_STALE_MS, SQUAD_READ_CACHE_MS } from './cacheTimes';
import type {
  ApplyVideoAnalysisRequest,
  ApplyVideoAnalysisResultDto,
  BodySiteDto,
  InjuryDocumentDto,
  InjuryDocumentKind,
  InjuryDto,
  InjuryOccasionDto,
  InjuryProposalDto,
  InjuryRequest,
  InjuryTypeDto,
  LeagueComparisonDto,
  MatchInjuryDto,
  MatchSheetDto,
  MatchSheetEntryInput,
  MatchVideoAnalysisDto,
  PlayerInjuryHistoryDto,
  Position,
  RelapseRequest,
  ResolveSuggestionRequest,
  SheetComparisonDto,
  SquadDetailDto,
  SquadDisciplineDto,
  SquadMatchDto,
  SquadPlayerDto,
  SquadPlayerProfileDto,
  SquadPlayerRequest,
  SquadSeasonTableDto,
  SquadStampDto,
  SquadStatsDto,
  SquadSummaryDto,
  SquadTimelineDto,
  SquadVisibility,
  SuggestionDto,
  VideoAnalysisStampDto,
} from '@/types/api';
import type {
  FederationRosterChoice,
  FederationRosterPreviewDto,
  FederationRosterSourceDto,
} from '@/types/federations';

/** Gestión de plantillas por el cuerpo técnico (las lecturas también valen para jugadores vinculados y plantillas públicas). */
export const squadsApi = {
  mine: () => http<SquadSummaryDto[]>('/api/squads/mine'),
  // Con silent, sin barra de carga: la recarga en segundo plano tras un cambio (propio o de otro, por la huella).
  get: (squadId: string, silent = false) => http<SquadDetailDto>(`/api/squads/${squadId}`, { staleMs: PAGE_STALE_MS, silent }),
  /** Huella de la página de la plantilla: muy ligera, se pregunta cada pocos segundos con la pestaña a la vista. */
  stamp: (squadId: string) => http<SquadStampDto>(`/api/squads/${squadId}/stamp`, { silent: true }),
  addPlayer: (squadId: string, body: SquadPlayerRequest) =>
    http<SquadPlayerDto>(`/api/squads/${squadId}/players`, { method: 'POST', body }),
  updatePlayer: (squadId: string, squadPlayerId: string, body: SquadPlayerRequest) =>
    http<SquadPlayerDto>(`/api/squads/${squadId}/players/${squadPlayerId}`, { method: 'PUT', body }),
  removePlayer: (squadId: string, squadPlayerId: string) =>
    http<SquadPlayerDto>(`/api/squads/${squadId}/players/${squadPlayerId}`, { method: 'DELETE' }),
  reinstatePlayer: (squadId: string, squadPlayerId: string) =>
    http<SquadPlayerDto>(`/api/squads/${squadId}/players/${squadPlayerId}/reinstate`, { method: 'POST' }),
  /** De qué federación se traen las fichas (la de la comunidad del equipo) y si se puede: sin leer su web. */
  federationRosterSource: (squadId: string, silent = false) =>
    http<FederationRosterSourceDto>(`/api/squads/${squadId}/players/import`, { silent }),
  // POST aunque solo lee: la web de la federación va con pausas y puede pasar del minuto, más que el tope de una lectura.
  previewFederationRoster: (squadId: string) =>
    http<FederationRosterPreviewDto>(`/api/squads/${squadId}/players/import/preview`, { method: 'POST' }),
  importFederationRoster: (squadId: string, players: FederationRosterChoice[]) =>
    http<SquadDetailDto>(`/api/squads/${squadId}/players/import`, { method: 'POST', body: { players } }),
  setVisibility: (squadId: string, visibility: SquadVisibility) =>
    http<SquadDetailDto>(`/api/squads/${squadId}/visibility`, { method: 'PUT', body: { visibility } }),
  setCallUpSize: (squadId: string, size: number | null) =>
    http<SquadDetailDto>(`/api/squads/${squadId}/call-up-size`, { method: 'PUT', body: { size } }),
  generatePlayerInviteCode: (squadId: string, squadPlayerId: string) =>
    http<SquadDetailDto>(`/api/squads/${squadId}/players/${squadPlayerId}/invite-code`, { method: 'POST' }),
  matches: (squadId: string) => http<SquadMatchDto[]>(`/api/squads/${squadId}/matches`, { staleMs: PAGE_STALE_MS }),
  sheet: (squadId: string, matchId: string) => http<MatchSheetDto>(`/api/squads/${squadId}/matches/${matchId}/sheet`),
  recordSheet: (squadId: string, matchId: string, entries: MatchSheetEntryInput[]) =>
    http<MatchSheetDto>(`/api/squads/${squadId}/matches/${matchId}/sheet`, { method: 'PUT', body: { entries } }),
  /** Propuesta de acta interna que sale del vídeo del partido (estado del análisis, calidad, equipos y jugadores seguidos). */
  videoAnalysis: (squadId: string, matchId: string, silent = false) =>
    http<MatchVideoAnalysisDto>(`/api/squads/${squadId}/matches/${matchId}/video-analysis`, { silent }),
  /** Solo la huella, cada pocos segundos mientras se analiza: si cambia, se vuelve a pedir el análisis entero. */
  videoAnalysisStamp: (squadId: string, matchId: string) =>
    http<VideoAnalysisStampDto>(`/api/squads/${squadId}/matches/${matchId}/video-analysis/stamp`, { silent: true }),
  /** Analiza (o vuelve a analizar) el vídeo indicado, o todos los de la plantilla en el partido. */
  requestVideoAnalysis: (squadId: string, matchId: string, videoId?: string) =>
    http<MatchVideoAnalysisDto>(`/api/squads/${squadId}/matches/${matchId}/video-analysis`, { method: 'POST', body: { videoId: videoId ?? null } }),
  /** Cancela lo que está en cola o analizándose del vídeo indicado (o de todos); 409 (video_analysis.not_active) si no hay nada. */
  cancelVideoAnalysis: (squadId: string, matchId: string, videoId?: string) =>
    http<MatchVideoAnalysisDto>(`/api/squads/${squadId}/matches/${matchId}/video-analysis/cancel`, { method: 'POST', body: { videoId: videoId ?? null } }),
  /** Pausa lo que está en cola o analizándose (espera donde va sin perder nada); 422 (video_analysis.not_pausable) si no hay nada. */
  pauseVideoAnalysis: (squadId: string, matchId: string, videoId?: string) =>
    http<MatchVideoAnalysisDto>(`/api/squads/${squadId}/matches/${matchId}/video-analysis/pause`, { method: 'POST', body: { videoId: videoId ?? null } }),
  /** Reanuda lo que está en pausa; 422 (video_analysis.not_paused) si no hay nada. */
  resumeVideoAnalysis: (squadId: string, matchId: string, videoId?: string) =>
    http<MatchVideoAnalysisDto>(`/api/squads/${squadId}/matches/${matchId}/video-analysis/resume`, { method: 'POST', body: { videoId: videoId ?? null } }),
  /** Vuelca al acta lo aceptado; 409 (video_analysis.overwrite) si pisa datos y no va confirmado. */
  applyVideoAnalysis: (squadId: string, matchId: string, body: ApplyVideoAnalysisRequest) =>
    http<ApplyVideoAnalysisResultDto>(`/api/squads/${squadId}/matches/${matchId}/video-analysis/apply`, { method: 'POST', body }),
  /** Compara con el acta guardada; las descargas pendientes las gestiona el backend. */
  compareSheet: (squadId: string, matchId: string) =>
    http<SheetComparisonDto>(`/api/squads/${squadId}/matches/${matchId}/sheet/comparison`),
  stats: (squadId: string) => http<SquadStatsDto>(`/api/squads/${squadId}/stats`, { cacheMs: SQUAD_READ_CACHE_MS }),
  seasonTable: (squadId: string, silent = false) => http<SquadSeasonTableDto>(`/api/squads/${squadId}/season-table`, { cacheMs: SQUAD_READ_CACHE_MS, silent }),
  /** Apercibidos y sancionados para el próximo partido de liga, y las tarjetas del cuerpo técnico. */
  discipline: (squadId: string, silent = false) => http<SquadDisciplineDto>(`/api/squads/${squadId}/discipline`, { cacheMs: SQUAD_READ_CACHE_MS, silent }),
  suggestions: (squadId: string) => http<SuggestionDto[]>(`/api/squads/${squadId}/suggestions`),
  resolveSuggestion: (squadId: string, suggestionId: string, body: ResolveSuggestionRequest) =>
    http<SuggestionDto[]>(`/api/squads/${squadId}/suggestions/${suggestionId}/resolve`, { method: 'POST', body }),
  playerProfile: (squadId: string, squadPlayerId: string) =>
    http<SquadPlayerProfileDto>(`/api/squads/${squadId}/players/${squadPlayerId}/profile`),
  /** El jugador frente a los de su puesto (o el de `as`) en la liga. */
  leagueComparison: (squadId: string, squadPlayerId: string, as?: Position | null) =>
    http<LeagueComparisonDto>(`/api/squads/${squadId}/players/${squadPlayerId}/league${as ? `?as=${as}` : ''}`, { staleMs: SQUAD_READ_CACHE_MS }),
  timeline: (squadId: string) => http<SquadTimelineDto>(`/api/squads/${squadId}/timeline`, { cacheMs: SQUAD_READ_CACHE_MS }),
  injuryTypes: () => http<InjuryTypeDto[]>('/api/squads/injury-types', { cacheMs: 60 * 60_000, reference: true }),
  // El catálogo de sitios del cuerpo (también los retirados, que enseñan las lesiones que ya los tienen).
  bodySites: () => http<BodySiteDto[]>('/api/squads/body-sites', { cacheMs: 60 * 60_000, reference: true }),
  injuries: (squadId: string, silent = false) => http<InjuryDto[]>(`/api/squads/${squadId}/injuries`, { silent }),
  // Partidos y entrenamientos ya empezados de la plantilla, los más recientes primero: dónde se pudo lesionar.
  injuryOccasions: (squadId: string) => http<InjuryOccasionDto[]>(`/api/squads/${squadId}/injury-occasions`),
  recordInjury: (squadId: string, body: InjuryRequest) => http<InjuryDto[]>(`/api/squads/${squadId}/injuries`, { method: 'POST', body }),
  updateInjury: (squadId: string, injuryId: string, body: InjuryRequest) => http<InjuryDto[]>(`/api/squads/${squadId}/injuries/${injuryId}`, { method: 'PUT', body }),
  closeInjury: (squadId: string, injuryId: string, returnedOn: string | null) =>
    http<InjuryDto[]>(`/api/squads/${squadId}/injuries/${injuryId}/close`, { method: 'POST', body: { returnedOn } }),
  reopenInjury: (squadId: string, injuryId: string) => http<InjuryDto[]>(`/api/squads/${squadId}/injuries/${injuryId}/reopen`, { method: 'POST' }),
  relapseInjury: (squadId: string, injuryId: string, body: RelapseRequest) =>
    http<InjuryDto[]>(`/api/squads/${squadId}/injuries/${injuryId}/relapse`, { method: 'POST', body }),
  playerInjuryHistory: (squadId: string, squadPlayerId: string) => http<PlayerInjuryHistoryDto>(`/api/squads/${squadId}/players/${squadPlayerId}/injuries`),
  deleteInjury: (squadId: string, injuryId: string) => http<InjuryDto[]>(`/api/squads/${squadId}/injuries/${injuryId}`, { method: 'DELETE' }),
  /** Posibles lesiones de las crónicas de los partidos: el club, el cuerpo técnico y el administrador (solo para leer). */
  injuryProposals: (squadId: string) => http<InjuryProposalDto[]>(`/api/squads/${squadId}/injury-proposals`, { silent: true }),
  dismissInjuryProposal: (squadId: string, proposalId: string) =>
    http<InjuryProposalDto[]>(`/api/squads/${squadId}/injury-proposals/${proposalId}/dismiss`, { method: 'POST' }),
  /** Lesiones de la plantilla en un partido, para sus sucesos (las posibles sin registrar, solo al club y al cuerpo técnico). */
  matchInjuries: (squadId: string, matchId: string) => http<MatchInjuryDto[]>(`/api/squads/${squadId}/matches/${matchId}/injuries`, { silent: true }),
  /** Prueba o informe de una lesión (PDF o imagen, hasta 15 MB): solo el club y el cuerpo técnico. */
  uploadInjuryDocument: (squadId: string, injuryId: string, file: File, kind: InjuryDocumentKind, note: string | null) => {
    const body = new FormData();
    body.append('file', file, file.name);
    body.append('kind', kind);
    if (note) body.append('note', note);
    return http<InjuryDto[]>(`/api/squads/${squadId}/injuries/${injuryId}/documents`, { method: 'POST', body });
  },
  /** Por la dirección del propio documento: en el historial, la lesión que pasó de temporada enseña también los de entonces. */
  deleteInjuryDocument: (document: InjuryDocumentDto) => http<InjuryDto[]>(document.url, { method: 'DELETE' }),
  /** El fichero de una prueba o un informe (con la sesión): el club, el cuerpo técnico y el propio jugador. */
  injuryDocumentFile: (document: InjuryDocumentDto) => httpBlob(document.url),
};

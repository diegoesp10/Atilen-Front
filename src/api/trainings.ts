import { http } from './http';
import { REFERENCE_CACHE_MS } from './cacheTimes';
import { qs } from './queryString';
import type { SquadPlayerDto } from '@/types/api';
import type {
  AttendanceInput,
  CallUpRequest,
  CallUpResponse,
  CallUpStampDto,
  CallUpSummaryDto,
  ExerciseDto,
  ExerciseRequest,
  MatchCallUpDto,
  MyCallUpDto,
  MyTrainingAttendanceDto,
  MyTrainingDto,
  PromoteTrialPlayerRequest,
  SquadAgendaItemDto,
  SquadGroundsDto,
  SquadTrainingAttendanceDto,
  TrainingCatalogDto,
  TrainingItemInput,
  TrainingRequest,
  TrainingSessionDto,
  TrainingSummaryDto,
  TrainingTrialPlayerRequest,
  TrialPlayerDto,
  TrialPlayerRequest,
} from '@/types/trainings';

/** Preparación semanal del cuerpo técnico: biblioteca de ejercicios, entrenamientos con asistencia y convocatorias. */
export const trainingsApi = {
  catalog: () => http<TrainingCatalogDto>('/api/trainings/catalog', { cacheMs: REFERENCE_CACHE_MS, reference: true }),
  exercises: (squadId: string) => http<ExerciseDto[]>(`/api/squads/${squadId}/exercises`),
  createExercise: (squadId: string, body: ExerciseRequest) => http<ExerciseDto[]>(`/api/squads/${squadId}/exercises`, { method: 'POST', body }),
  updateExercise: (squadId: string, exerciseId: string, body: ExerciseRequest) =>
    http<ExerciseDto[]>(`/api/squads/${squadId}/exercises/${exerciseId}`, { method: 'PUT', body }),
  deleteExercise: (squadId: string, exerciseId: string) => http<ExerciseDto[]>(`/api/squads/${squadId}/exercises/${exerciseId}`, { method: 'DELETE' }),
  /** Sesiones entre dos días (YYYY-MM-DD, ambos incluidos). */
  list: (squadId: string, from: string, to: string) => http<TrainingSummaryDto[]>(`/api/squads/${squadId}/trainings?from=${from}&to=${to}`),
  /** Entrenamientos y partidos entre dos días (YYYY-MM-DD, ambos incluidos), cada uno con su tipo, para el calendario. */
  agenda: (squadId: string, from: string, to: string) => http<SquadAgendaItemDto[]>(`/api/squads/${squadId}/agenda?from=${from}&to=${to}`),
  get: (squadId: string, sessionId: string) => http<TrainingSessionDto>(`/api/squads/${squadId}/trainings/${sessionId}`),
  plan: (squadId: string, body: TrainingRequest) => http<TrainingSummaryDto[]>(`/api/squads/${squadId}/trainings`, { method: 'POST', body }),
  update: (squadId: string, sessionId: string, body: TrainingRequest) => http<TrainingSessionDto>(`/api/squads/${squadId}/trainings/${sessionId}`, { method: 'PUT', body }),
  setItems: (squadId: string, sessionId: string, items: TrainingItemInput[]) =>
    http<TrainingSessionDto>(`/api/squads/${squadId}/trainings/${sessionId}/items`, { method: 'PUT', body: { items } }),
  setAttendance: (squadId: string, sessionId: string, entries: AttendanceInput[]) =>
    http<TrainingSessionDto>(`/api/squads/${squadId}/trainings/${sessionId}/attendance`, { method: 'PUT', body: { entries } }),
  /** De una en una y solo si no ha acabado (lo ya entrenado no se borra). */
  remove: (squadId: string, sessionId: string) => http<boolean>(`/api/squads/${squadId}/trainings/${sessionId}`, { method: 'DELETE' }),
  /** Jugadores de prueba: sin ficha, se apuntan a las sesiones a las que vienen; con ficha pasan a la plantilla. */
  addTrialToTraining: (squadId: string, sessionId: string, body: TrainingTrialPlayerRequest) =>
    http<TrainingSessionDto>(`/api/squads/${squadId}/trainings/${sessionId}/trial-players`, { method: 'POST', body }),
  removeTrialFromTraining: (squadId: string, sessionId: string, trialPlayerId: string) =>
    http<TrainingSessionDto>(`/api/squads/${squadId}/trainings/${sessionId}/trial-players/${trialPlayerId}`, { method: 'DELETE' }),
  trialPlayers: (squadId: string, silent = false) => http<TrialPlayerDto[]>(`/api/squads/${squadId}/trial-players`, { silent }),
  createTrialPlayer: (squadId: string, body: TrialPlayerRequest) => http<TrialPlayerDto>(`/api/squads/${squadId}/trial-players`, { method: 'POST', body }),
  updateTrialPlayer: (squadId: string, trialPlayerId: string, body: TrialPlayerRequest) =>
    http<TrialPlayerDto>(`/api/squads/${squadId}/trial-players/${trialPlayerId}`, { method: 'PUT', body }),
  deleteTrialPlayer: (squadId: string, trialPlayerId: string) => http<boolean>(`/api/squads/${squadId}/trial-players/${trialPlayerId}`, { method: 'DELETE' }),
  promoteTrialPlayer: (squadId: string, trialPlayerId: string, body: PromoteTrialPlayerRequest) =>
    http<SquadPlayerDto>(`/api/squads/${squadId}/trial-players/${trialPlayerId}/promote`, { method: 'POST', body }),
  callUps: (squadId: string) => http<CallUpSummaryDto[]>(`/api/squads/${squadId}/callups`),
  /** silent: la recarga en segundo plano de la convocatoria abierta, sin barra de carga. */
  callUp: (squadId: string, matchId: string, silent = false) =>
    http<MatchCallUpDto>(`/api/squads/${squadId}/matches/${matchId}/callup`, { silent }),
  /** Solo la huella, cada pocos segundos mientras la convocatoria está abierta: si cambia, se vuelve a pedir entera. */
  callUpStamp: (squadId: string, matchId: string) =>
    http<CallUpStampDto>(`/api/squads/${squadId}/matches/${matchId}/callup/stamp`, { silent: true }),
  saveCallUp: (squadId: string, matchId: string, body: CallUpRequest) =>
    http<MatchCallUpDto>(`/api/squads/${squadId}/matches/${matchId}/callup`, { method: 'PUT', body }),
  grounds: (squadId: string) => http<SquadGroundsDto>(`/api/squads/${squadId}/grounds`),
  resendCallUp: (squadId: string, matchId: string) =>
    http<MatchCallUpDto>(`/api/squads/${squadId}/matches/${matchId}/callup/resend`, { method: 'POST' }),
  /** Lado del jugador. */
  mine: () => http<MyTrainingDto[]>('/api/players/me/trainings'),
  /** Entrenamientos hechos por cada jugador de la plantilla (o por uno), entre dos fechas o en toda la temporada. */
  squadAttendance: (squadId: string, filter: { from?: string | null; to?: string | null; squadPlayerId?: string | null } = {}) =>
    http<SquadTrainingAttendanceDto>(`/api/squads/${squadId}/trainings/attendance${qs({ from: filter.from, to: filter.to, squadPlayerId: filter.squadPlayerId })}`),
  /** Los del jugador que mira, de una temporada (squadId) o de todas. */
  myAttendance: (filter: { squadId?: string | null; from?: string | null; to?: string | null } = {}) =>
    http<MyTrainingAttendanceDto>(`/api/players/me/trainings/attendance${qs({ squadId: filter.squadId, from: filter.from, to: filter.to })}`),
  reportAbsence: (sessionId: string, willMiss: boolean, reason: string | null) =>
    http<TrainingSessionDto>(`/api/players/me/trainings/${sessionId}/absence`, { method: 'PUT', body: { willMiss, reason } }),
  myCallUps: () => http<MyCallUpDto[]>('/api/players/me/callups'),
  respondCallUp: (callUpId: string, response: CallUpResponse) =>
    http<MyCallUpDto>(`/api/players/me/callups/${callUpId}/response`, { method: 'PUT', body: { response } }),
  /** Doble check: la abre el jugador. Sin barra de carga, va en segundo plano. */
  markCallUpSeen: (callUpId: string) => http<MyCallUpDto>(`/api/players/me/callups/${callUpId}/seen`, { method: 'PUT', silent: true, keepCache: true }),
};

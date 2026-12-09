import { http } from './http';
import { qs } from './queryString';
import type {
  ExerciseCopyRequest,
  ExercisesCopiedDto,
  FollowDto,
  FollowRequest,
  FollowTargetsDto,
  PlannedSessionDto,
  PlannedSessionRequest,
} from '@/types/api';
import type { ExerciseDto, ExerciseRequest, TrainingItemInput } from '@/types/trainings';

/**
 * Herramientas propias de las cuentas de jugador y de entrenador, con club o sin él: el seguimiento de equipos y
 * jugadores y, el entrenador, su biblioteca de ejercicios y su planificación. Solo tocan lo de quien pregunta.
 */
export const personalApi = {
  follows: () => http<FollowDto[]>('/api/follows'),
  /** Para los botones «Seguir»: si se puede seguir y a quién se sigue ya. */
  followTargets: () => http<FollowTargetsDto>('/api/follows/targets', { silent: true, cacheMs: 30_000 }),
  follow: (body: FollowRequest) => http<FollowDto>('/api/follows', { method: 'POST', body }),
  setFollowNote: (followId: string, note: string | null) =>
    http<FollowDto>(`/api/follows/${followId}/note`, { method: 'PUT', body: { note } }),
  unfollow: (followId: string) => http<boolean>(`/api/follows/${followId}`, { method: 'DELETE' }),
  exercises: () => http<ExerciseDto[]>('/api/coaches/me/exercises'),
  createExercise: (body: ExerciseRequest) => http<ExerciseDto[]>('/api/coaches/me/exercises', { method: 'POST', body }),
  updateExercise: (exerciseId: string, body: ExerciseRequest) =>
    http<ExerciseDto[]>(`/api/coaches/me/exercises/${exerciseId}`, { method: 'PUT', body }),
  deleteExercise: (exerciseId: string) => http<ExerciseDto[]>(`/api/coaches/me/exercises/${exerciseId}`, { method: 'DELETE' }),
  /** De mi biblioteca a la de una plantilla de cuyo cuerpo técnico formo parte (devuelve la de la plantilla). */
  copyToSquad: (body: ExerciseCopyRequest) =>
    http<ExercisesCopiedDto>('/api/coaches/me/exercises/copy-to-squad', { method: 'POST', body }),
  /** De la biblioteca de una de mis plantillas a la mía (devuelve la mía). */
  copyFromSquad: (body: ExerciseCopyRequest) =>
    http<ExercisesCopiedDto>('/api/coaches/me/exercises/copy-from-squad', { method: 'POST', body }),
  /** Sesiones planificadas entre dos días (yyyy-mm-dd, ambos incluidos, como mucho 120 días). */
  planned: (from: string, to: string) => http<PlannedSessionDto[]>(`/api/coaches/me/planner${qs({ from, to })}`),
  plannedSession: (sessionId: string) => http<PlannedSessionDto>(`/api/coaches/me/planner/${sessionId}`),
  plan: (body: PlannedSessionRequest) => http<PlannedSessionDto>('/api/coaches/me/planner', { method: 'POST', body }),
  updatePlanned: (sessionId: string, body: PlannedSessionRequest) =>
    http<PlannedSessionDto>(`/api/coaches/me/planner/${sessionId}`, { method: 'PUT', body }),
  setPlannedItems: (sessionId: string, items: TrainingItemInput[]) =>
    http<PlannedSessionDto>(`/api/coaches/me/planner/${sessionId}/items`, { method: 'PUT', body: { items } }),
  deletePlanned: (sessionId: string) => http<boolean>(`/api/coaches/me/planner/${sessionId}`, { method: 'DELETE' }),
};

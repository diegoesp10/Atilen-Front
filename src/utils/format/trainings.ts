import type { AttendanceStatus, CallUpResponse, ExerciseType, TrainingKind, Weekday } from '@/types/api';

// --- Entrenamientos y convocatorias ---

export const trainingKindLabels: Record<TrainingKind, string> = {
  Season: 'Entrenamiento de la semana',
  Preseason: 'Pretemporada',
  Recovery: 'Recuperación',
  MatchPreparation: 'Preparación del partido',
  Other: 'Otro',
};

export const exerciseTypeLabels: Record<ExerciseType, string> = {
  Warmup: 'Calentamiento',
  Technical: 'Técnico',
  Tactical: 'Táctico',
  Physical: 'Físico',
  Goalkeeping: 'Porteros',
  SetPieces: 'Balón parado',
  Game: 'Partidillo',
  Cooldown: 'Vuelta a la calma',
  Other: 'Otro',
};

export const attendanceStatusLabels: Record<AttendanceStatus, string> = {
  Expected: 'Cuenta con venir',
  WillMiss: 'Va a faltar',
  Attended: 'Vino',
  Missed: 'Faltó',
};

/** La asistencia del propio jugador, dicha a él («Asistencia realizada» con su check), nunca «Vino». */
export const myAttendanceLabels: Record<AttendanceStatus, string> = {
  Expected: 'Asistencia pendiente',
  WillMiss: 'Falta avisada',
  Attended: 'Asistencia realizada',
  Missed: 'No asististe',
};

export const myAttendanceIcons: Record<AttendanceStatus, string> = {
  Expected: 'clock',
  WillMiss: 'triangle-exclamation',
  Attended: 'circle-check',
  Missed: 'circle-xmark',
};

export const attendanceStatusTone: Record<AttendanceStatus, 'green' | 'amber' | 'red' | 'slate' | 'blue'> = {
  Expected: 'blue',
  WillMiss: 'amber',
  Attended: 'green',
  Missed: 'red',
};

export const callUpResponseLabels: Record<CallUpResponse, string> = {
  Pending: 'Sin firmar',
  Confirmed: 'Firmada',
  Acknowledged: 'Enterado',
};

export const callUpResponseTone: Record<CallUpResponse, 'green' | 'amber' | 'red' | 'slate' | 'blue'> = {
  Pending: 'amber',
  Confirmed: 'green',
  Acknowledged: 'slate',
};

export const weekdayLabels: Record<Weekday, string> = {
  Monday: 'Lunes',
  Tuesday: 'Martes',
  Wednesday: 'Miércoles',
  Thursday: 'Jueves',
  Friday: 'Viernes',
  Saturday: 'Sábado',
  Sunday: 'Domingo',
};

export const weekdays: Weekday[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const formatDurationMinutes = (minutes: number) =>
  minutes >= 60 ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}` : `${minutes} min`;

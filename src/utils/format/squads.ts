import type {
  AccountType,
  AppointmentStatus,
  Position,
  SquadPlayerSource,
  SquadVisibility,
  StaffRole,
} from '@/types/api';
import type { Tone } from './tones';

// --- Cuentas, puestos, cuerpo técnico y fichas de la plantilla ---

export const accountTypeLabels: Record<AccountType, string> = {
  Player: 'Jugador',
  Coach: 'Cuerpo técnico',
  Club: 'Club',
};

export const positionLabels: Record<Position, string> = {
  Goalkeeper: 'Portero',
  Defender: 'Defensa',
  Midfielder: 'Centrocampista',
  Forward: 'Delantero',
};

export const positionShortLabels: Record<Position, string> = {
  Goalkeeper: 'POR',
  Defender: 'DEF',
  Midfielder: 'MED',
  Forward: 'DEL',
};

export const positionOptions = (Object.keys(positionLabels) as Position[]).map((value) => ({
  value,
  label: positionLabels[value],
}));

export const staffRoleLabels: Record<StaffRole, string> = {
  HeadCoach: 'Primer entrenador',
  AssistantCoach: 'Segundo entrenador',
  Delegate: 'Delegado',
  Physio: 'Fisio',
  Analyst: 'Analista',
  Other: 'Otro',
};

/** El icono de cada puesto del cuerpo técnico, delante de su nombre en las etiquetas de rol y equipo. */
export const staffRoleIcons: Record<StaffRole, string> = {
  HeadCoach: 'chalkboard-user',
  AssistantCoach: 'clipboard-list',
  Delegate: 'clipboard-user',
  Physio: 'kit-medical',
  Analyst: 'chart-line',
  Other: 'user',
};

export const staffRoleOptions = (Object.keys(staffRoleLabels) as StaffRole[]).map((value) => ({
  value,
  label: staffRoleLabels[value],
}));

export const visibilityLabels: Record<SquadVisibility, string> = {
  Private: 'Privada',
  Public: 'Abierta a solicitudes',
};

// De dónde salió cada ficha, bajo el nombre en la lista de fichas.
export const squadPlayerSourceLabels: Record<SquadPlayerSource, string> = {
  Manual: 'añadido a mano',
  PublishedRoster: 'futbolasturiano.es',
  Federation: 'ficha de la federación',
};

export const appointmentStatusLabels: Record<AppointmentStatus, string> = {
  Pending: 'Pendiente de canjear',
  Active: 'Vigente',
  Expired: 'Caducado',
  Revoked: 'Revocado',
};

export const appointmentStatusTone = (status: AppointmentStatus): Tone =>
  status === 'Active' ? 'green' : status === 'Pending' ? 'amber' : status === 'Revoked' ? 'red' : 'slate';

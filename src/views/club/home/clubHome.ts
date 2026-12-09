import type { AppointmentDto, AppointmentStatus, ClubTeamDto, CreateAppointmentRequest, StaffRole } from '@/types/api';

/** Formularios y cuentas del panel del club (equipos y nombramientos de sus técnicos), sin estado. */

export interface AppointmentForm { teamId: string; coachName: string; email: string; role: StaffRole; validUntil: string }

export const emptyAppointmentForm = (): AppointmentForm => ({ teamId: '', coachName: '', email: '', role: 'HeadCoach', validUntil: '' });

export const appointmentRequest = (form: AppointmentForm): CreateAppointmentRequest => ({
  teamId: form.teamId,
  coachName: form.coachName.trim(),
  email: form.email.trim() || null,
  role: form.role,
  validUntil: form.validUntil || null,
});

/** Los equipos en el selector del formulario: sin temporada en curso no se puede nombrar a nadie. */
export const appointmentTeamOptions = (teams: ClubTeamDto[]) =>
  teams.map((t) => ({ value: t.teamId, label: t.teamName, hint: t.competitionName ?? undefined, disabled: !t.seasonId, crest: t.teamCrestUrl ?? `/api/teams/${t.teamId}/crest` }));

export const appointmentOrder: Record<AppointmentStatus, number> = { Pending: 0, Active: 1, Expired: 2, Revoked: 3 };

// De partida, lo más reciente primero: así manda la fecha dentro de cada estado (el orden inicial) y en los empates.
export const newestFirst = (appointments: readonly AppointmentDto[]) => [...appointments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

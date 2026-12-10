import type { InjuryFormMode, InjuryFormPreset } from '@/components/squads/injury-form/injuryForm';
import type { InjuryDto, InjuryHistoryEntryDto, InjuryProposalDto } from '@/types/api';
import { proposalOccasion } from '@/utils/injuryOccasion';

// Reglas del control de lesionados que no dependen de la pantalla: qué lesión está abierta, qué se puede corregir o
// borrar, por qué no se puede dar el alta, deshacerla o registrar una recaída, y las cuentas de días.

export const BUSY_TITLE = 'Espera a que termine lo que se está guardando';

// --- Fechas ---
export const localDay = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 86_400_000);
export const daysLabel = (n: number) => (n === 1 ? '1 día' : `${n} días`);

// Lo que tardó frente a lo que se previó al dar el parte (de las que tienen el alta).
export function forecastDiff(i: InjuryDto) {
  return i.returnedOn && i.initialExpectedDays != null ? i.daysOut - i.initialExpectedDays : null;
}
export function forecastNote(i: InjuryDto) {
  const diff = forecastDiff(i);
  if (diff === null) return null;
  if (diff === 0) return `previstos ${i.initialExpectedDays} al dar el parte: justo lo previsto`;
  return `previstos ${i.initialExpectedDays} al dar el parte (${Math.abs(diff)} ${diff > 0 ? 'más' : 'menos'})`;
}

// --- Qué se puede hacer con cada lesión ---
export const isOpen = (e: InjuryHistoryEntryDto) => e.injury.active && !e.injury.playerLeft && !e.otherSquad;
// Lo que se corrige es de esta plantilla y de quien sigue en ella; lo de otra temporada (o lo que pasó a ella) se consulta.
export const editableEntry = (e: InjuryHistoryEntryDto, canManage: boolean) => canManage && !e.otherSquad && !e.injury.playerLeft && !e.injury.continuedOn;
export const deletableEntry = (e: InjuryHistoryEntryDto, canManage: boolean) => canManage && !e.otherSquad;
export const hasOpen = (entries: InjuryHistoryEntryDto[], squadPlayerId: string) => entries.some((e) => isOpen(e) && e.injury.squadPlayerId === squadPlayerId);
export const hasRelapse = (entries: InjuryHistoryEntryDto[], injury: InjuryDto) => entries.some((e) => e.injury.relapseOfInjuryId === injury.id);
export const relapseOf = (entries: InjuryHistoryEntryDto[], injury: InjuryDto) =>
  injury.relapseOfInjuryId ? (entries.find((e) => e.injury.id === injury.relapseOfInjuryId)?.injury ?? null) : null;
export const openInjuryOf = (entries: InjuryHistoryEntryDto[], squadPlayerId: string) =>
  entries.find((e) => isOpen(e) && e.injury.squadPlayerId === squadPlayerId)?.injury ?? null;

// Deshacer el alta es para un alta dada por error; si ha vuelto a lesionarse, es una recaída (y la primera conserva
// lo que tardó en recuperarse).
export function reopenBlocked(injury: InjuryDto, entries: InjuryHistoryEntryDto[], busy: boolean) {
  if (busy) return BUSY_TITLE;
  if (hasOpen(entries, injury.squadPlayerId)) return 'Ya tiene una lesión abierta: no puede tener dos a la vez';
  if (hasRelapse(entries, injury)) return 'Tiene una recaída registrada después del alta: bórrala antes de deshacer el alta';
  return undefined;
}
export function relapseBlocked(injury: InjuryDto, entries: InjuryHistoryEntryDto[], busy: boolean) {
  if (busy) return BUSY_TITLE;
  if (hasOpen(entries, injury.squadPlayerId)) return 'Ya tiene una lesión abierta: dale el alta antes de registrar una recaída';
  return undefined;
}

// La que viene de la temporada anterior casi nunca se borra: si ya se recuperó, lo que toca es el alta con su día.
export function removeMessage(injury: InjuryDto, entries: InjuryHistoryEntryDto[]) {
  const parts = [
    injury.continuesInjuryId
      ? 'Viene de la temporada anterior. Si ya se recuperó, mejor dale el alta con el día en que volvió: así queda lo que tardó de verdad. Bórrala solo si no es suya o se registró por error: la de la temporada anterior se queda allí como historial y no se vuelve a pasar.'
      : 'Se registró por error y no quedará en el historial.',
  ];
  if (hasRelapse(entries, injury)) parts.push('Su recaída se queda como una lesión más.');
  if (injury.continuedOn) parts.push('La de la temporada siguiente se queda, con su parte.');
  return parts.join(' ');
}

/** Por qué no se puede dar el alta todavía con ese día: ni antes del parte ni después de hoy. */
export function closeBlocked(closing: InjuryDto | null, returnedOn: string, today: string, busy: boolean) {
  if (busy) return BUSY_TITLE;
  if (!closing || !returnedOn) return 'Pon el día del alta';
  if (returnedOn < closing.startedOn) return 'El alta no puede ser anterior al parte';
  if (returnedOn > today) return 'El alta no puede ser posterior a hoy: mientras no la tenga, cambia la vuelta prevista';
  return undefined;
}

// --- El formulario ---
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// El formulario sale relleno con lo que cuenta la crónica (el tipo que encaja, el partido como el sitio donde se lesionó,
// su día como parte y la vuelta prevista con la duración media del tipo); se revisa y se guarda.
export function proposalPreset(p: InjuryProposalDto, today: string): InjuryFormPreset {
  const reason = `${capitalize(p.phrase)} (crónica del J${p.matchday}, ${p.homeTeam} – ${p.awayTeam})`;
  return {
    squadPlayerId: p.squadPlayerId,
    type: p.suggestedType,
    reason: reason.length <= 300 ? reason : capitalize(p.phrase).slice(0, 300),
    startedOn: p.matchDate > today ? today : p.matchDate,
    occasion: proposalOccasion(p),
    lockOccasion: true,
    lockPlayer: true,
    proposal: p,
  };
}

// La recaída no puede empezar antes del alta de la lesión de la que viene (tampoco al corregirla).
export function formStartMinOf(mode: InjuryFormMode, target: InjuryDto | null, entries: InjuryHistoryEntryDto[]) {
  if (!target) return undefined;
  if (mode === 'relapse') return target.returnedOn ?? undefined;
  if (mode === 'edit' && target.relapseOfInjuryId) return relapseOf(entries, target)?.returnedOn ?? undefined;
  return undefined;
}

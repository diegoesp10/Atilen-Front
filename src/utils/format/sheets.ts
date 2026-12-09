import type { OfficialEventType, OfficialStaffRole, SheetDifferenceDto, SuggestionStatus } from '@/types/api';
import type { Tone } from './tones';

// --- Actas: la de la federación, el comparador y las sugerencias de los jugadores ---

const officialStaffRoleLabels: Record<OfficialStaffRole, string> = {
  HeadCoach: 'Entrenador',
  AssistantCoach: 'Segundo entrenador',
  GoalkeeperCoach: 'Entrenador de porteros',
  FitnessCoach: 'Preparador físico',
  TeamDelegate: 'Delegado',
  FieldDelegate: 'Delegado de campo',
  Physio: 'Fisioterapeuta',
  Medical: 'Servicio médico',
  KitManager: 'Encargado de material',
  Other: 'Cuerpo técnico',
};

const asSentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

/** Función del cuerpo técnico en las actas sin las abreviaturas de la federación («2ºEntrenador», «DEL. Campo»). */
export function officialStaffLabel(role: OfficialStaffRole, label: string | null): string {
  const text = (label ?? '').trim();
  if (role === 'AssistantCoach' && /pr[aá]ctica/i.test(text)) return 'Entrenador en prácticas';
  if (role === 'AssistantCoach' && text && !/^2/.test(text)) return asSentence(text);
  if (role === 'Other' && text) return asSentence(text);
  return officialStaffRoleLabels[role];
}

export const suggestionStatusLabels: Record<SuggestionStatus, string> = {
  Pending: 'Pendiente',
  Approved: 'Aprobada',
  Declined: 'Rechazada',
};

export const suggestionStatusTone: Record<SuggestionStatus, Tone> = { Pending: 'amber', Approved: 'green', Declined: 'red' };

export const officialEventLabels: Record<OfficialEventType, string> = {
  Goal: 'Gol',
  PenaltyGoal: 'Gol de penalti',
  OwnGoal: 'Gol en propia puerta',
  YellowCard: 'Amarilla',
  SecondYellow: 'Segunda amarilla',
  RedCard: 'Roja',
  Substitution: 'Cambio',
};

/** Web de la que sale el acta pública (hoy solo la federación). */
export const sheetSourceLabel = (provider: string | null | undefined) =>
  provider === 'asturfutbol' ? 'asturfutbol.es (federación)' : provider ?? 'web de actas';

const nameParticles = new Set(['de', 'del', 'la', 'las', 'los', 'y']);
const lowerEs = (text: string) => text.toLocaleLowerCase('es-ES');

/**
 * Una persona tal y como la escribe el acta de la federación («QUINTANA TORRES, DIEGO») en la forma de la app («Diego
 * Quintana Torres»): primero el nombre, mayúscula inicial si venía todo en mayúsculas y las partículas de los apellidos en
 * minúscula («David del Valle Prieto»). Es lo mismo que hace la API con los árbitros (`Referee.DisplayName`).
 */
export function sheetPersonName(name: string): string {
  let clean = name.trim().split(/\s+/).join(' ');
  const comma = clean.indexOf(',');
  if (comma > 0) clean = `${clean.slice(comma + 1).trim()} ${clean.slice(0, comma).trim()}`.trim();
  if (clean.toLocaleUpperCase('es-ES') === clean) {
    clean = lowerEs(clean).replace(/(^|[\s'.-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toLocaleUpperCase('es-ES'));
  }
  const words = clean.split(' ');
  return words.map((word, i) => (i > 0 && i < words.length - 1 && nameParticles.has(lowerEs(word)) ? lowerEs(word) : word)).join(' ');
}

export const sheetFieldLabels: Record<SheetDifferenceDto['field'], string> = {
  played: 'Jugó',
  started: 'Titular',
  minutes: 'Minutos',
  goals: 'Goles',
  yellowCards: 'Amarillas',
  redCard: 'Roja',
};

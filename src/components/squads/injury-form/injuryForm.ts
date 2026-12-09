import type { ChoiceOption } from '@/components/ui/choice';
import type { SelectOption } from '@/components/ui/SearchSelect.vue';
import type {
  BodySide,
  BodySiteDto,
  BodySiteKind,
  InjuryDto,
  InjuryGrade,
  InjuryMechanism,
  InjuryOccasionDto,
  InjuryOccasionKind,
  InjuryProposalDto,
  InjuryType,
  InjuryTypeDto,
} from '@/types/api';
import { formatDate, formatTime, toDateKey } from '@/utils/format';
import { sideMissing, siteMissing, type Unknown } from '@/utils/injuryAnatomy';

// Reglas del formulario de la lesión que no dependen de la pantalla: con qué se abre, qué jugadores, tipos y sitios
// ofrece, cuándo se puede guardar y qué se manda.

export type InjuryFormMode = 'new' | 'edit' | 'relapse';

export interface InjuryFormPlayer {
  id: string;
  fullName: string;
  photoUrl?: string | null;
  /** No se le puede elegir: por qué (sale en la lista, sin poder elegirlo). */
  unavailable?: string | null;
}

/** Lo que viene ya rellenado al abrir: desde la crónica de un partido, desde un entrenamiento… */
export interface InjuryFormPreset {
  squadPlayerId?: string | null;
  type?: InjuryType | null;
  reason?: string;
  startedOn?: string;
  /** Dónde se lesionó; undefined deja el que tenga la lesión (al corregirla). */
  occasion?: InjuryOccasionDto | null;
  /** El sitio viene dado (el partido de la crónica, el entrenamiento desde el que se registra): aquí no se cambia. */
  lockOccasion?: boolean;
  lockPlayer?: boolean;
  /** La posible lesión de la crónica que queda registrada con esta. */
  proposal?: InjuryProposalDto | null;
  /** Dónde fue en el cuerpo; sin ellos, lo que sugiere la crónica (si es del mismo tipo). */
  site?: string | null;
  side?: BodySide | null;
}

export type Where = InjuryOccasionKind | 'None';

export interface InjuryFormFields {
  squadPlayerId: string | null;
  type: InjuryType | null;
  reason: string;
  startedOn: string;
  expectedReturnOn: string;
  // Dónde fue en el cuerpo: el sitio que se manda (con sitio fijo y sin precisar, el fijo) y su lado.
  site: string | null;
  side: BodySide | null;
  grade: InjuryGrade | Unknown;
  mechanism: InjuryMechanism | Unknown;
}

export const BUSY_TITLE = 'Espera a que termine lo que se está guardando';

export const addDays = (day: string, days: number) => {
  const date = new Date(`${day}T12:00:00`);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
};
export const daysLabel = (n: number) => (n === 1 ? '1 día' : `${n} días`);
export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const emptyFields = (today: string): InjuryFormFields => ({
  squadPlayerId: null,
  type: null,
  reason: '',
  startedOn: today,
  expectedReturnOn: '',
  site: null,
  side: null,
  grade: 'Unknown',
  mechanism: 'Unknown',
});

// --- Con qué se abre ---
/** Al corregir una lesión se parte de ella; si no, de lo que viene rellenado (o de la lesión de la que es recaída). */
export const editsTarget = (mode: InjuryFormMode, target: InjuryDto | null) => mode === 'edit' && !!target;

export function startingOccasion(mode: InjuryFormMode, target: InjuryDto | null, preset: InjuryFormPreset) {
  return preset.occasion !== undefined ? preset.occasion : mode === 'edit' ? (target?.occasion ?? null) : null;
}

/** Los campos con los que se abre; sin la vuelta prevista, que se propone con la duración media del tipo. */
export function startingFields(mode: InjuryFormMode, target: InjuryDto | null, preset: InjuryFormPreset, occasion: InjuryOccasionDto | null, today: string): InjuryFormFields {
  if (mode === 'edit' && target) {
    return {
      squadPlayerId: target.squadPlayerId,
      type: target.type,
      reason: target.reason ?? '',
      startedOn: target.startedOn,
      expectedReturnOn: target.expectedReturnOn ?? '',
      site: target.site ?? null,
      side: target.side ?? null,
      grade: target.grade ?? 'Unknown',
      mechanism: target.mechanism ?? 'Unknown',
    };
  }
  const relapse = mode === 'relapse';
  const type = relapse ? (target?.type ?? null) : (preset.type ?? null);
  const day = preset.startedOn ?? occasion?.day ?? today;
  // La recaída es la misma lesión que vuelve: en el mismo sitio y del mismo lado, si no se cambia.
  const proposal = preset.proposal ?? null;
  const suggested = proposal && proposal.suggestedType === type ? proposal : null;
  return {
    squadPlayerId: relapse ? (target?.squadPlayerId ?? null) : (preset.squadPlayerId ?? null),
    type,
    reason: preset.reason ?? '',
    startedOn: day > today ? today : day,
    expectedReturnOn: '',
    site: relapse ? (target?.site ?? null) : preset.site !== undefined ? preset.site : (suggested?.suggestedSite ?? null),
    side: relapse ? (target?.side ?? null) : preset.side !== undefined ? preset.side : (suggested?.suggestedSide ?? null),
    grade: 'Unknown',
    mechanism: 'Unknown',
  };
}

// --- Jugador y tipo ---
export function playerOptionsOf(players: InjuryFormPlayer[], injuredPlayerIds: string[] | undefined, target: InjuryDto | null | undefined): SelectOption[] {
  const injured = new Set(injuredPlayerIds ?? []);
  return players.map((p) => {
    const why = p.unavailable || (injured.has(p.id) && target?.squadPlayerId !== p.id ? 'ya tiene una lesión abierta' : null);
    return { value: p.id, label: p.fullName, photo: p.photoUrl ?? null, disabled: !!why, hint: why || undefined };
  });
}

// Solo se ofrecen los tipos que el administrador no ha retirado; al corregir una lesión que tiene uno retirado (o al
// registrar su recaída), ese sigue disponible para ella.
export function typeOptionsOf(types: InjuryTypeDto[], current: InjuryDto | null | undefined, typesLoaded: boolean): SelectOption[] {
  const options: SelectOption[] = types
    .filter((t) => t.active || t.type === current?.type)
    .map((t) => ({
      value: t.type,
      label: t.label,
      hint: !t.active ? 'ya no se ofrece para lesiones nuevas' : t.averageDays ? `≈ ${t.averageDays} días` : 'sin referencia',
    }));
  if (current && typesLoaded && !types.some((t) => t.type === current.type))
    options.push({ value: current.type, label: current.typeLabel, hint: 'ya no se ofrece para lesiones nuevas' });
  return options;
}

export function averageDaysOf(types: InjuryTypeDto[], type: InjuryType | null, target: InjuryDto | null | undefined) {
  return types.find((t) => t.type === type)?.averageDays ?? (target?.type === type ? target?.averageDays : null) ?? null;
}

// --- Dónde se lesionó ---
export const whereOptions: ChoiceOption<Where>[] = [
  { value: 'Match', label: 'En un partido', icon: 'futbol' },
  { value: 'Training', label: 'En un entrenamiento', icon: 'dumbbell' },
  { value: 'None', label: 'En otro sitio', icon: 'location-dot' },
];

// Lo que ya ha empezado y, en una recaída, lo que es después del alta de la anterior.
export function kindOccasionsOf(occasions: InjuryOccasionDto[] | null, where: Where, today: string, startMin: string | undefined) {
  return (occasions ?? []).filter((o) => o.kind === where && o.day <= today && (!startMin || o.day >= startMin));
}

export const occasionHint = (o: InjuryOccasionDto) => (o.kind === 'Training' && o.at ? `${formatDate(o.day)} · ${formatTime(o.at)}` : formatDate(o.day));

/** Con el sitio con el que se abre, aunque ya no salga en la lista (la lesión que viene de la temporada anterior). */
export function occasionOptionsOf(kindOccasions: InjuryOccasionDto[], initial: InjuryOccasionDto | null, where: Where): SelectOption[] {
  const list = [...kindOccasions];
  if (initial && initial.kind === where && !list.some((o) => o.id === initial.id)) list.unshift(initial);
  return list.map((o) => ({ value: o.id, label: o.label, hint: occasionHint(o) }));
}

export function selectedOccasionOf(occasions: InjuryOccasionDto[] | null, occasionId: string | null, initial: InjuryOccasionDto | null, where: Where) {
  if (where === 'None' || !occasionId) return null;
  return (occasions ?? []).find((o) => o.id === occasionId) ?? (initial?.id === occasionId ? initial : null);
}

/** El parte no puede ser antes del alta de la lesión anterior ni del día en que se lesionó. */
export function startedMinOf(startMin: string | undefined, occasionDay: string | undefined) {
  const days = [startMin, occasionDay].filter((d): d is string => !!d).sort();
  return days.length ? days[days.length - 1] : undefined;
}

// --- Guardar ---
export const formTitle = (mode: InjuryFormMode, target: InjuryDto | null | undefined) =>
  mode === 'edit' ? 'Corregir la lesión' : mode === 'relapse' ? `Recaída de ${target?.playerName ?? 'la lesión'}` : 'Nueva lesión';

export interface FormCheck {
  busy: boolean;
  mode: InjuryFormMode;
  form: InjuryFormFields;
  today: string;
  startMin?: string;
  asksSite: boolean;
  sitesLoaded: boolean;
  sitesError: string | null;
  chosenSite: BodySiteDto | null;
  siteKind: BodySiteKind | null | undefined;
  asksSide: boolean;
  sideSite: BodySiteDto | null;
  where: Where;
  selectedOccasion: InjuryOccasionDto | null;
}

/** Por qué no se puede guardar todavía; undefined si se puede. */
export function formBlockedOf(c: FormCheck) {
  const { form } = c;
  if (c.busy) return BUSY_TITLE;
  if (c.mode === 'new' && !form.squadPlayerId) return 'Elige al jugador';
  if (!form.type) return 'Elige el tipo de lesión';
  if (c.asksSite) {
    if (!c.sitesLoaded) return c.sitesError ? 'No se ha podido cargar la lista de sitios del cuerpo' : 'Cargando los sitios del cuerpo…';
    if (!c.chosenSite) return siteMissing(c.siteKind ?? 'Zone');
    if (c.asksSide && !form.side) return sideMissing(c.sideSite as BodySiteDto);
  }
  if (c.where !== 'None' && !c.selectedOccasion) return c.where === 'Match' ? 'Elige el partido en que se lesionó' : 'Elige el entrenamiento en que se lesionó';
  if (!form.startedOn) return 'Pon la fecha del parte';
  if (form.startedOn > c.today) return 'La fecha del parte no puede ser posterior a hoy';
  if (c.startMin && form.startedOn < c.startMin) return 'La recaída no puede empezar antes del alta de la lesión anterior';
  const o = c.selectedOccasion;
  if (o && form.startedOn < o.day) return `La fecha del parte no puede ser anterior al día en que se lesionó (${formatDate(o.day)})`;
  if (form.expectedReturnOn && form.expectedReturnOn < form.startedOn) return 'La vuelta prevista no puede ser anterior al parte';
  return undefined;
}

export const occasionFields = (o: InjuryOccasionDto | null) => ({
  matchId: o?.kind === 'Match' ? o.id : null,
  trainingSessionId: o?.kind === 'Training' ? o.id : null,
});

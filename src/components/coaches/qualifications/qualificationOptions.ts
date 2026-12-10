import type { ChoiceOption } from '@/components/ui/choice';
import type { CoachQualificationDto, QualificationKind } from '@/types/api';

// Los mismos topes que la API (CoachQualification y QualificationDocument).
export const MAX_QUALIFICATIONS = 30;
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const FIRST_YEAR = 1950;
export const TITLE_MAX = 120;
export const INSTITUTION_MAX = 120;
export const DETAILS_MAX = 500;

export const QUALIFICATION_KINDS: readonly ChoiceOption<QualificationKind>[] = [
  { value: 'CoachingLicense', label: 'Título de entrenador', icon: 'certificate' },
  { value: 'OfficialStudies', label: 'Estudios oficiales', icon: 'graduation-cap', title: 'Grado, licenciatura, ciclo formativo…' },
  { value: 'Postgraduate', label: 'Máster o posgrado', icon: 'book-open' },
  { value: 'Course', label: 'Curso o certificado', icon: 'chalkboard-user' },
  { value: 'Other', label: 'Otra', icon: 'file-lines' },
];

export const kindIcon = (kind: QualificationKind) => QUALIFICATION_KINDS.find((k) => k.value === kind)?.icon ?? 'file-lines';

// Lo que se suele poner en cada tipo: se propone mientras se escribe, pero vale cualquier otro nombre.
const TITLE_SUGGESTIONS: Record<QualificationKind, readonly string[]> = {
  CoachingLicense: [
    'Licencia UEFA Pro',
    'Licencia UEFA A',
    'Licencia UEFA B',
    'Licencia UEFA C',
    'Entrenador de Fútbol Nivel 1',
    'Entrenador de Fútbol Nivel 2',
    'Entrenador de Fútbol Nivel 3',
    'Técnico Deportivo en Fútbol',
    'Técnico Deportivo Superior en Fútbol',
    'Entrenador de Porteros',
    'Entrenador de Fútbol Sala',
    'Monitor de Fútbol Base',
  ],
  OfficialStudies: [
    'Grado en Ciencias de la Actividad Física y del Deporte',
    'Grado en Fisioterapia',
    'Grado en Nutrición Humana y Dietética',
    'Grado en Psicología',
    'Grado en Medicina',
    'Técnico Superior en Enseñanza y Animación Sociodeportiva',
    'Técnico en Actividades Físicas y Deportivas',
  ],
  Postgraduate: [
    'Máster en Preparación Física en Fútbol',
    'Máster en Readaptación de Lesiones',
    'Máster en Fisioterapia Deportiva',
    'Máster en Dirección Deportiva',
    'Máster en Análisis Táctico y Scouting',
    'Máster en Psicología del Deporte',
  ],
  Course: [
    'Curso de Análisis de Vídeo',
    'Curso de Scouting',
    'Curso de Preparación Física',
    'Curso de Entrenador de Porteros',
    'Curso de Vendaje Funcional',
    'Primeros auxilios y RCP',
  ],
  Other: [],
};

export const INSTITUTION_HINTS: Record<QualificationKind, string> = {
  CoachingLicense: 'Escuela de Entrenadores de tu federación, RFEF…',
  OfficialStudies: 'Universidad o instituto, y ciudad',
  Postgraduate: 'Universidad o escuela, y ciudad',
  Course: 'Quién lo organizó',
  Other: 'Dónde la hiciste',
};

const fold = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Hasta `max` propuestas del tipo que contienen lo escrito (sin contar la que ya está escrita entera). */
export function titleSuggestions(kind: QualificationKind, typed: string, max = 5): string[] {
  const text = fold(typed);
  return TITLE_SUGGESTIONS[kind].filter((title) => fold(title) !== text && fold(title).includes(text)).slice(0, max);
}

/** «2019 – 2021», «2022», «Desde 2024 · Cursándola» o «Cursándola»; vacío si no tiene años. */
export function qualificationPeriod(q: Pick<CoachQualificationDto, 'startYear' | 'endYear' | 'inProgress'>): string {
  if (q.inProgress) return q.startYear ? `Desde ${q.startYear} · Cursándola` : 'Cursándola';
  if (q.startYear && q.endYear && q.startYear !== q.endYear) return `${q.startYear} – ${q.endYear}`;
  return q.endYear || q.startYear ? String(q.endYear ?? q.startYear) : '';
}

/** El título de entrenador más reciente que enseña: el que va junto a su nombre en la cabecera del perfil. */
export const headlineLicense = (qualifications: readonly CoachQualificationDto[]) =>
  qualifications.find((q) => q.kind === 'CoachingLicense' && q.isPublic && !q.inProgress) ?? null;

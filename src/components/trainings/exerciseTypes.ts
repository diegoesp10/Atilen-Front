import type { ExerciseType } from '@/types/api';

// Icono y color de cada tipo de ejercicio, para reconocerlos de un vistazo en la biblioteca. Son colores de categoría, no
// de estado, pero van macizos como los demás rótulos: los tokens -solid donde hay uno y, para naranja, violeta y turquesa,
// el 700 de la paleta (justificados en scripts/check-palette.mjs). La letra llega a 4,5:1 en los dos temas.
export const exerciseTypeStyle: Record<ExerciseType, { icon: string; chip: string }> = {
  Warmup: { icon: 'fire-flame-curved', chip: 'bg-orange-700 text-white' },
  Technical: { icon: 'futbol', chip: 'bg-info-solid text-white' },
  Tactical: { icon: 'chess-knight', chip: 'bg-violet-700 text-white' },
  Physical: { icon: 'dumbbell', chip: 'bg-danger-solid text-white' },
  Goalkeeping: { icon: 'hand', chip: 'bg-warning-solid text-on-warning' },
  SetPieces: { icon: 'flag', chip: 'bg-accent-solid text-white' },
  Game: { icon: 'people-group', chip: 'bg-success-solid text-white' },
  Cooldown: { icon: 'wind', chip: 'bg-teal-700 text-white' },
  Other: { icon: 'ellipsis', chip: 'bg-neutral-solid text-white' },
};

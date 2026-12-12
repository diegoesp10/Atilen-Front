import type { MatchDto } from '@/types/api';
import { outcomeFor, outcomeLabels, type Outcome } from '@/utils/format';

// Colores del resultado de un partido ya jugado, desde el punto de vista del equipo: verde si ganó, amarillo si empató y
// rojo si perdió (tokens win, draw y loss de style.css). solid: el rótulo, con su letra encima (on-*), que llega a 4,5:1 en
// los dos temas. tint y bar: el fondo y la franja de un partido en el calendario.
export type Result = Exclude<Outcome, null>;

// fill: el punto de color del mes en el móvil.
export const resultStyle: Record<Result, { label: string; solid: string; tint: string; bar: string; fill: string }> = {
  win: {
    label: 'Victoria',
    solid: 'bg-win-solid text-on-win',
    tint: 'border-win-solid/40 bg-win-solid/15',
    bar: 'border-l-win-solid',
    fill: 'bg-win-solid',
  },
  draw: {
    label: 'Empate',
    solid: 'bg-draw-solid text-on-draw',
    tint: 'border-draw-solid/50 bg-draw-solid/15',
    bar: 'border-l-draw-solid',
    fill: 'bg-draw-solid',
  },
  loss: {
    label: 'Derrota',
    solid: 'bg-loss-solid text-on-loss',
    tint: 'border-loss-solid/40 bg-loss-solid/15',
    bar: 'border-l-loss-solid',
    fill: 'bg-loss-solid',
  },
};

/** El marcador tal cual (local primero), o null si aún no lo hay. */
export const scoreOf = (match: MatchDto) => (match.homeGoals !== null && match.awayGoals !== null ? `${match.homeGoals}-${match.awayGoals}` : null);

/** «Victoria 2-1» para títulos y lectores de pantalla; null si no se ha jugado. */
export function resultText(match: MatchDto, teamId: string) {
  const outcome = outcomeFor(match, teamId);
  return outcome ? `${resultStyle[outcome].label} ${scoreOf(match)}` : null;
}

export { outcomeFor, outcomeLabels };

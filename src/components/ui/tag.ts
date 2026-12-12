import type { OutcomeTone, Tone } from '@/utils/format';

/**
 * Los colores de los rótulos (Badge, CountTag e IconTag), siempre macizos. green, amber, red y blue son los estados
 * (correcto, aviso, error, información) y slate, el que no dice ninguno; win, draw y loss, el resultado de un partido;
 * starter, el titular del acta; club, lo de tu club; plain, una marca que no pide atención; on, encima de algo ya pintado.
 */
export type TagTone = Tone | OutcomeTone | 'starter' | 'club' | 'plain' | 'on';

export const tagTones: Record<TagTone, string> = {
  green: 'bg-success-solid text-white',
  amber: 'bg-warning-solid text-on-warning',
  red: 'bg-danger-solid text-white',
  blue: 'bg-info-solid text-white',
  slate: 'bg-neutral-solid text-white',
  win: 'bg-win-solid text-on-win',
  draw: 'bg-draw-solid text-on-draw',
  loss: 'bg-loss-solid text-on-loss',
  starter: 'bg-starter-solid text-white',
  club: 'bg-accent-solid text-white',
  plain: 'bg-slate-200 text-slate-700',
  on: 'bg-white/25 text-white',
};

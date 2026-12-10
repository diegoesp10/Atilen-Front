// Las opciones de TeamSwitcher, aparte del componente para que las use cualquier módulo .ts.
import type { Tone } from '@/utils/format';

/** Un equipo del selector (o, con `id` null, todos a la vez). */
export interface TeamSwitcherOption {
  id: string | null;
  name: string;
  shortName?: string | null;
  crestUrl?: string | null;
  /** Un icono en vez del escudo (todos los equipos). */
  icon?: string;
  /** Debajo del nombre: su liga, cuántos equipos son... */
  caption?: string | null;
  /** A la derecha, en una pastilla: «Abierta», «3 sin apuntar». */
  status?: { label: string; tone: Tone; live?: boolean } | null;
}

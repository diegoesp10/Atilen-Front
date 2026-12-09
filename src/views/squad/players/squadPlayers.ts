import type { LocationQuery } from 'vue-router';
import type { ChoiceOption } from '@/components/ui/choice';
import type { TabItem } from '@/components/ui/tabs';
import type { Position, SquadPlayerDto, SquadPlayerRequest, SquadVisibility } from '@/types/api';
import { positionOptions, visibilityLabels } from '@/utils/format';

/** Textos, opciones y cuentas de la página «Plantilla» (fichas, invitaciones y temporada), sin estado. */

// Dos subpestañas en «Plantilla», en la dirección (?tab=fichas) para volver a ellas: la temporada de cada jugador y las
// fichas con las invitaciones, los lesionados y el cuerpo técnico. El aviso de una posible lesión lleva a #lesiones, que
// está en las fichas.
export type PlayersTab = 'temporada' | 'fichas';

export const playersTabsOf = (canEdit: boolean): TabItem[] => [
  { key: 'temporada', label: 'Temporada', icon: 'table-list' },
  canEdit
    ? { key: 'fichas', label: 'Fichas e invitaciones', short: 'Fichas', icon: 'clipboard-user' }
    : { key: 'fichas', label: 'Fichas', icon: 'clipboard-user' },
];

export function playersTabOf(query: LocationQuery, hash: string): PlayersTab {
  if (query.tab === 'fichas') return 'fichas';
  if (query.tab === 'temporada') return 'temporada';
  return hash === '#lesiones' ? 'fichas' : 'temporada';
}

// Los de baja siguen en la lista, en su último grupo «De baja»: ya no se convocan, alinean ni citan.
export const isLeft = (p: SquadPlayerDto) => p.status !== 'Active';

// Fichas: llegan por nombre. Se ordena solo por lo que no se edita en la fila (lee la ficha guardada, no el
// formulario), así que una edición en curso no mueve su fila.
const positionRank = Object.fromEntries(positionOptions.map((o, i) => [o.value, i])) as Record<Position, number>;
export type PlayersSortKey = 'name' | 'position' | 'account';
export const playerSortGetters: Record<PlayersSortKey, (p: SquadPlayerDto) => number | string | null> = {
  name: (p) => p.fullName,
  position: (p) => (p.position ? positionRank[p.position] : null),
  account: (p) => (p.linked ? 1 : 0),
};

export interface PlayerForm {
  fullName: string;
  position: Position | '';
  shirtNumber: number | '';
}

export const toRequest = (form: PlayerForm): SquadPlayerRequest => ({
  fullName: form.fullName.trim(),
  position: form.position || null,
  shirtNumber: typeof form.shirtNumber === 'number' ? form.shirtNumber : null,
});

/** Enlace de alta (/registro?invite=CODIGO) que lleva ya puesto el código personal. */
export const inviteLink = (code: string) => `${window.location.origin}/registro?invite=${code}`;

export const visibilityOptions: ChoiceOption<SquadVisibility>[] = (['Private', 'Public'] as const).map((value) => ({ value, label: visibilityLabels[value] }));

// Convocatorias: a cuántos se convoca.
export const callUpMin = 7;
export const callUpMax = 30;
export type CallUpMode = 'ask' | 'fixed';
export const callUpModeOptions: ChoiceOption<CallUpMode>[] = [
  { value: 'ask', label: 'Preguntar en cada partido' },
  { value: 'fixed', label: 'Número fijo' },
];

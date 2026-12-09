import { formatClipClock, formatClipLength, highlightKindLabels } from '@/components/highlights/highlights';
import type { ClubStorageClipDto } from '@/types/api';

// Cómo se enseña en «Espacio de vídeo» cada recorte de jugada que ocupa el espacio de un equipo.

/** Su nombre: el que le puso quien la guardó; si solo va en notas a árbitros, lo dice. */
export const clipTitle = (clip: Pick<ClubStorageClipDto, 'title'>) => clip.title ?? 'Jugada de una nota al árbitro';

/** «Gol · 12:34,5 – 12:49,2 · 14,7 s»: su tipo y el tramo del vídeo del partido del que sale. */
export function clipStretch(clip: Pick<ClubStorageClipDto, 'kind' | 'startSeconds' | 'endSeconds' | 'durationSeconds'>): string {
  const stretch = `${formatClipClock(clip.startSeconds)} – ${formatClipClock(clip.endSeconds)} · ${formatClipLength(clip.durationSeconds)}`;
  return clip.kind ? `${highlightKindLabels[clip.kind]} · ${stretch}` : stretch;
}

const count = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

/** «El cuerpo técnico y 2 jugadores · en 1 nota al árbitro»: por qué ocupa (cada cuenta tiene su copia del mismo archivo). */
export function clipHolders(clip: Pick<ClubStorageClipDto, 'staffCopies' | 'playerCopies' | 'refereeNotes'>): string {
  const people = [
    clip.staffCopies > 0 ? (clip.staffCopies === 1 ? 'El cuerpo técnico' : `${clip.staffCopies} del cuerpo técnico`) : null,
    clip.playerCopies > 0 ? count(clip.playerCopies, 'jugador', 'jugadores') : null,
  ].filter((part): part is string => part !== null);
  const library = people.join(' y ');
  const notes = clip.refereeNotes > 0 ? `en ${count(clip.refereeNotes, 'nota al árbitro', 'notas a árbitros')}` : '';
  if (!library) return notes ? notes.charAt(0).toUpperCase() + notes.slice(1) : '';
  return notes ? `${library} · ${notes}` : library;
}

import { describe, expect, it } from 'vitest';
import { clipHolders, clipStretch, clipTitle } from '@/components/licensing/storageClips';

describe('jugadas del espacio de vídeo', () => {
  it('dice quién tiene cada jugada: cuerpo técnico, jugadores y notas a árbitros', () => {
    expect(clipHolders({ staffCopies: 1, playerCopies: 2, refereeNotes: 0 })).toBe('El cuerpo técnico y 2 jugadores');
    expect(clipHolders({ staffCopies: 2, playerCopies: 1, refereeNotes: 1 })).toBe('2 del cuerpo técnico y 1 jugador · en 1 nota al árbitro');
    expect(clipHolders({ staffCopies: 0, playerCopies: 0, refereeNotes: 2 })).toBe('En 2 notas a árbitros');
    expect(clipHolders({ staffCopies: 0, playerCopies: 0, refereeNotes: 0 })).toBe('');
  });

  it('nombra la jugada y su tramo; la que solo va en una nota al árbitro, lo dice', () => {
    expect(clipTitle({ title: 'Golazo de Pelayo' })).toBe('Golazo de Pelayo');
    expect(clipTitle({ title: null })).toBe('Jugada de una nota al árbitro');
    expect(clipStretch({ kind: 'Goal', startSeconds: 754.3, endSeconds: 769, durationSeconds: 14.7 })).toBe('Gol · 12:34,3 – 12:49,0 · 14,7 s');
    expect(clipStretch({ kind: null, startSeconds: 3725, endSeconds: 3737, durationSeconds: 12 })).toBe('1:02:05,0 – 1:02:17,0 · 12 s');
  });
});

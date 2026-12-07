import { nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { useClipRange } from '@/composables/useClipRange';

const bounds = { minSeconds: 3, maxSeconds: 60 };

function setup(at = 754.34, duration: number | null = 5400) {
  const player = { currentTime: vi.fn(() => at), seek: vi.fn(), playRange: vi.fn() };
  return { range: useClipRange({ player, durationSeconds: duration, bounds }), player };
}

describe('el tramo de una jugada', () => {
  it('«Aquí» en el inicio pone el final a 10 s, y al revés', async () => {
    const { range } = setup(754.34);
    range.markStart();
    expect([range.start, range.end]).toEqual([754.3, 764.3]);

    const other = setup(12).range;
    other.markEnd();
    expect([other.start, other.end]).toEqual([2, 12]);

    await nextTick();
    expect(range.startText).toBe('12:34,3');
    expect(range.ready).toBe(true);
  });

  it('lee lo escrito al salir del campo y deshace lo que no es un tiempo', async () => {
    const { range } = setup();
    range.startText = '10:00';
    range.read('start');
    range.endText = '10:20,5';
    range.read('end');
    expect([range.start, range.end, range.length]).toEqual([600, 620.5, 20.5]);

    range.startText = 'ayer';
    range.read('start');
    await nextTick();
    expect(range.startText).toBe('10:00,0');
    expect(range.start).toBe(600);
  });

  it('dice por qué no vale: al revés, demasiado corta o larga y pasada del vídeo', () => {
    const { range } = setup(0, 100);
    range.set(20, 10);
    expect(range.problem).toBe('El final tiene que ir después del inicio.');
    range.set(10, 11);
    expect(range.problem).toBe('Una jugada dura entre 3 y 60 segundos.');
    range.set(10, 80);
    expect(range.problem).toBe('Una jugada dura entre 3 y 60 segundos.');
    range.set(90, 105);
    expect(range.problem).toBe('El final se pasa del vídeo.');
    expect(range.ready).toBe(false);
  });

  it('«Ver el tramo» lo reproduce y se para al final; sin reproductor no se marca', () => {
    const { range, player } = setup();
    range.set(30, 40);
    range.preview();
    expect(player.playRange).toHaveBeenCalledWith(30, 40);

    const blind = useClipRange({ player: null, durationSeconds: null, bounds });
    blind.markStart();
    expect(blind.canMark).toBe(false);
    expect(blind.start).toBeNull();
  });
});

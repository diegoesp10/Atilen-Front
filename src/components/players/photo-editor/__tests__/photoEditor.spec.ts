import { describe, expect, it } from 'vitest';
import { boxMoved, CACHE, polygonArea, remember, toImage, type Placement } from '../photoEditor';

describe('editor de la foto: geometría sin estado', () => {
  it('lleva un punto del marco a la foto con el encuadre, también girada y en espejo', () => {
    const centered: Placement = { x: 400, y: 500, scale: 2, rotation: 0, flip: false };
    expect(toImage(centered, { x: 400, y: 500 }, 1000, 800)).toEqual({ x: 500, y: 400 });
    expect(toImage(centered, { x: 420, y: 500 }, 1000, 800)).toEqual({ x: 510, y: 400 });
    expect(toImage({ ...centered, flip: true }, { x: 420, y: 500 }, 1000, 800)).toEqual({ x: 490, y: 400 });
    const turned = toImage({ ...centered, rotation: 90 }, { x: 400, y: 520 }, 1000, 800);
    expect(turned.x).toBeCloseTo(510);
    expect(turned.y).toBeCloseTo(400);
  });

  it('mide el área de un lazo sin importar el sentido en que se dibuja', () => {
    const square = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
    expect(polygonArea(square)).toBe(100);
    expect(polygonArea([...square].reverse())).toBe(100);
  });

  it('solo vuelve a encuadrar cuando la figura cambia de verdad', () => {
    const box = { x: 100, y: 100, w: 200, h: 400 };
    expect(boxMoved(box, { ...box, w: 210 })).toBe(false);
    expect(boxMoved(box, { ...box, w: 260 })).toBe(true);
    expect(boxMoved(box, { ...box, x: 140 })).toBe(true);
    expect(boxMoved(null, null)).toBe(false);
    expect(boxMoved(box, null)).toBe(true);
  });

  it('la caché guarda las últimas y saca la más antigua', () => {
    const cache = new Map<string, number>();
    for (let i = 0; i <= CACHE; i++) remember(cache, `k${i}`, i);
    expect(cache.size).toBe(CACHE);
    expect(cache.has('k0')).toBe(false);
    expect(cache.get(`k${CACHE}`)).toBe(CACHE);
  });
});

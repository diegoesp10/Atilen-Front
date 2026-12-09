// Lo que no depende del estado del editor de la foto (PhotoEditor): medidas del resultado y del lienzo de trabajo,
// límites, los tipos de los retoques y los gestos, y la geometría del encuadre.
import type { Box } from '@/utils/figureCutout';

export const OUT_W = 800;
export const OUT_H = 1000;
export const MARGIN = 90;
export const STAGE_W = OUT_W + 2 * MARGIN;
export const STAGE_H = OUT_H + 2 * MARGIN;
export const MIN_ZOOM = 0.3;
export const MAX_ZOOM = 3;
export const MAX_ROTATION = 45;
export const HISTORY = 60;
// Máscaras y resaltados guardados: cada máscara ocupa lo que la foto (hasta ~8 MB), así que solo los últimos.
export const CACHE = 8;
// Un lazo que encierra menos que esto (px² del resultado) se toma por un toque sin querer.
export const MIN_LASSO_AREA = 400;

export type Tool = 'move' | 'erase' | 'restore' | 'people';
export type Shape = 'brush' | 'lasso';
export interface Point { x: number; y: number }
// Los puntos van en píxeles de la foto: así el retoque no depende de cómo esté encuadrada.
export interface Stroke { mode: 'erase' | 'restore'; shape: Shape; radius: number; points: number[] }
export interface MaskState { kept: number[]; strokes: Stroke[] }
export interface Placement { x: number; y: number; scale: number; rotation: number; flip: boolean }
// El resaltado de una mancha, solo de su caja (en píxeles de la foto).
export interface Highlight { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number }
export type Gesture =
  | { kind: 'pan'; last: Point }
  | { kind: 'pinch'; ids: [number, number]; dist: number; angle: number; mid: Point; from: Placement }
  | { kind: 'stroke'; stroke: Stroke }
  | { kind: 'lasso'; stroke: Stroke; path: Point[] }
  | { kind: 'tap'; start: Point; moved: boolean };

export function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

/** Guarda en una caché de `CACHE` entradas como mucho: la más antigua sale primero. */
export function remember<T>(cache: Map<string, T>, key: string, value: T) {
  if (cache.size >= CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}

/** La figura ha cambiado lo bastante (tamaño o centro) como para volver a encuadrarla. */
export function boxMoved(a: Box | null, b: Box | null) {
  if (!a || !b) return a !== b;
  return Math.abs(a.w - b.w) > 0.15 * a.w || Math.abs(a.h - b.h) > 0.15 * a.h || Math.abs(a.x + a.w / 2 - (b.x + b.w / 2)) > 0.15 * a.w;
}

/** Lleva el lienzo al encuadre: centro de la foto (`w` × `h`) en el marco, escala, giro y espejo. */
export function applyPlacement(ctx: CanvasRenderingContext2D, p: Placement, w: number, h: number) {
  ctx.translate(p.x, p.y);
  ctx.rotate((p.rotation * Math.PI) / 180);
  ctx.scale(p.flip ? -p.scale : p.scale, p.scale);
  ctx.translate(-w / 2, -h / 2);
}

/** Un punto del marco (px del resultado) en píxeles de la foto (`w` × `h`) con el encuadre `placement`. */
export function toImage(placement: Placement, p: Point, w: number, h: number): Point {
  const a = (-placement.rotation * Math.PI) / 180;
  const dx = p.x - placement.x;
  const dy = p.y - placement.y;
  const rx = dx * Math.cos(a) - dy * Math.sin(a);
  const ry = dx * Math.sin(a) + dy * Math.cos(a);
  return { x: (placement.flip ? -rx : rx) / placement.scale + w / 2, y: ry / placement.scale + h / 2 };
}

export function polygonArea(path: Point[]) {
  let twice = 0;
  for (let i = 0; i < path.length; i++) {
    const a = path[i]!;
    const b = path[(i + 1) % path.length]!;
    twice += a.x * b.y - b.x * a.y;
  }
  return Math.abs(twice) / 2;
}

import { computed, reactive, ref } from 'vue';
import type { Box } from '@/utils/figureCutout';
import { applyPlacement, clamp, MAX_ROTATION, MAX_ZOOM, MIN_ZOOM, OUT_H, OUT_W, toImage, type Placement, type Point } from './photoEditor';

/**
 * El encuadre de la foto (`W` × `H`) en el marco: centro (px del resultado), escala, giro y espejo. `framing.byHand` dice
 * si el usuario ya lo ha tocado: mientras no, el encuadre sigue a lo que elige (personas, recorte, fondo). `changed`
 * avisa de que hay que volver a pintar el lienzo de trabajo.
 */
export function usePhotoPlacement(W: number, H: number, changed: () => void) {
  const placement = reactive<Placement>({ x: OUT_W / 2, y: OUT_H / 2, scale: 1, rotation: 0, flip: false });
  const fitScale = ref(1);
  const framing = { byHand: false };
  const zoom = computed(() => placement.scale / fitScale.value);
  const frameCenter = { x: OUT_W / 2, y: OUT_H / 2 };

  // Una persona, por la altura (de cintura para arriba los hombros pueden salirse por los lados, como en las fichas de
  // los profesionales); varias (`together`), además por el ancho, para que quepan todas. Sin figura (`box`), la foto
  // entera cubre el marco. El espejo se respeta.
  function fit(box: Box | null, together: boolean) {
    placement.rotation = 0;
    if (box) {
      const s = Math.min((OUT_H * 0.94) / box.h, together ? (OUT_W * 0.96) / box.w : Infinity);
      const offset = (box.x + box.w / 2 - W / 2) * s;
      placement.scale = s;
      placement.x = OUT_W / 2 - (placement.flip ? -offset : offset);
      placement.y = OUT_H - (box.y + box.h - H / 2) * s;
    } else {
      placement.scale = Math.max(OUT_W / W, OUT_H / H);
      placement.x = OUT_W / 2;
      placement.y = OUT_H / 2;
    }
    fitScale.value = placement.scale;
    framing.byHand = false;
    changed();
  }

  function zoomAround(at: Point, scale: number) {
    const s = clamp(scale, fitScale.value * MIN_ZOOM, fitScale.value * MAX_ZOOM);
    const k = s / placement.scale;
    placement.x = at.x - (at.x - placement.x) * k;
    placement.y = at.y - (at.y - placement.y) * k;
    placement.scale = s;
    changed();
  }

  function rotateAround(at: Point, degrees: number) {
    const r = clamp(degrees, -MAX_ROTATION, MAX_ROTATION);
    const d = ((r - placement.rotation) * Math.PI) / 180;
    const dx = placement.x - at.x;
    const dy = placement.y - at.y;
    placement.x = at.x + Math.cos(d) * dx - Math.sin(d) * dy;
    placement.y = at.y + Math.sin(d) * dx + Math.cos(d) * dy;
    placement.rotation = r;
    changed();
  }

  function flip() {
    placement.x = OUT_W - placement.x;
    placement.flip = !placement.flip;
    placement.rotation = -placement.rotation;
    changed();
  }

  function setZoom(value: number) {
    framing.byHand = true;
    zoomAround(frameCenter, fitScale.value * value);
  }

  function setRotation(value: number) {
    framing.byHand = true;
    rotateAround(frameCenter, Math.abs(value) < 1 ? 0 : value);
  }

  return {
    placement, framing, zoom, frameCenter, fit, zoomAround, rotateAround, flip, setZoom, setRotation,
    /** Un punto del marco en píxeles de la foto. */
    toImage: (p: Point) => toImage(placement, p, W, H),
    /** Lleva el lienzo al encuadre de ahora. */
    applyPlacement: (ctx: CanvasRenderingContext2D) => applyPlacement(ctx, placement, W, H),
  };
}

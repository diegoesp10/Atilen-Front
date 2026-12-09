// El dibujo del editor de la foto (PhotoEditor), sin estado: los retoques sobre la máscara, el resaltado de una persona y
// el lienzo de trabajo entero a partir de lo que se le pasa.
import type { CutOut } from '@/utils/figureCutout';
import { applyPlacement, MARGIN, OUT_H, OUT_W, STAGE_H, STAGE_W, type Gesture, type Highlight, type Placement, type Point, type Shape, type Stroke, type Tool } from './photoEditor';

// La huella del pincel (borde suave), la misma para todos los editores: se crea la primera vez que se pinta.
let dab: HTMLCanvasElement | null = null;
function brushDab() {
  if (!dab) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    dab = c;
  }
  return dab;
}

function paintDab(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.drawImage(brushDab(), x - r, y - r, 2 * r, 2 * r);
}

/** Pinta el trazo de pincel desde el punto `from` (índice en `points`): mientras se hace, solo lo nuevo. */
export function paintBrush(ctx: CanvasRenderingContext2D, stroke: Stroke, from: number) {
  const p = stroke.points;
  ctx.globalCompositeOperation = stroke.mode === 'erase' ? 'destination-out' : 'source-over';
  if (from === 0) paintDab(ctx, p[0]!, p[1]!, stroke.radius);
  const step = Math.max(1, stroke.radius * 0.25);
  for (let i = Math.max(2, from); i + 1 < p.length; i += 2) {
    const x0 = p[i - 2]!, y0 = p[i - 1]!, x1 = p[i]!, y1 = p[i + 1]!;
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 1; k <= n; k++) paintDab(ctx, x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, stroke.radius);
  }
  ctx.globalCompositeOperation = 'source-over';
}

export function paintLasso(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  const p = stroke.points;
  if (p.length < 6) return;
  ctx.globalCompositeOperation = stroke.mode === 'erase' ? 'destination-out' : 'source-over';
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(p[0]!, p[1]!);
  for (let i = 2; i + 1 < p.length; i += 2) ctx.lineTo(p[i]!, p[i + 1]!);
  ctx.closePath();
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

export function paintStroke(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  if (stroke.shape === 'lasso') paintLasso(ctx, stroke);
  else paintBrush(ctx, stroke, 0);
}

// Solo la caja de la mancha: con muchas motas sueltas, un lienzo del tamaño de la foto por cada una agotaría la memoria.
export function buildHighlight(cut: CutOut, id: number, removing: boolean): Highlight {
  const W = cut.original.width;
  const H = cut.original.height;
  const { maskWidth: w, maskHeight: h, labels } = cut;
  const box = cut.people[id]!.box;
  const sx = w / W;
  const sy = h / H;
  const x0 = Math.max(0, Math.floor(box.x * sx));
  const y0 = Math.max(0, Math.floor(box.y * sy));
  const x1 = Math.min(w, Math.ceil((box.x + box.w) * sx));
  const y1 = Math.min(h, Math.ceil((box.y + box.h) * sy));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, x1 - x0);
  canvas.height = Math.max(1, y1 - y0);
  const ctx = canvas.getContext('2d')!;
  const data = ctx.createImageData(canvas.width, canvas.height);
  // Verde para añadir: el azul se confundiría con el fondo de la ficha.
  const [r, g, b] = removing ? [239, 68, 68] : [34, 197, 94];
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (labels[y * w + x] !== id) continue;
      const i = ((y - y0) * canvas.width + (x - x0)) * 4;
      data.data[i] = r;
      data.data[i + 1] = g;
      data.data[i + 2] = b;
      data.data[i + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  return { canvas, x: x0 / sx, y: y0 / sy, w: canvas.width / sx, h: canvas.height / sy };
}

/** Lo que se ve en el lienzo de trabajo. */
export interface StageScene {
  original: HTMLCanvasElement;
  /** La foto ya recortada con la máscara. */
  figure: HTMLCanvasElement;
  removeBackground: boolean;
  tool: Tool;
  shape: Shape;
  brush: number;
  placement: Placement;
  /** La persona bajo el ratón con «Personas», resaltada. */
  highlight: Highlight | null;
  /** Se está moviendo la foto: se ven las guías de los tercios. */
  moving: boolean;
  gesture: Gesture | null;
  cursor: Point | null;
}

export function drawStage(canvas: HTMLCanvasElement, scene: StageScene) {
  const { original, figure, removeBackground, tool, shape, brush, placement, highlight, moving, cursor } = scene;
  const dpr = window.devicePixelRatio || 1;
  const cssWidth = canvas.clientWidth;
  if (!cssWidth) return;
  const width = Math.round(cssWidth * dpr);
  const height = Math.round((width * STAGE_H) / STAGE_W);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const k = width / STAGE_W;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, width, height);
  ctx.setTransform(k, 0, 0, k, k * MARGIN, k * MARGIN);

  if (removeBackground) {
    const g = ctx.createLinearGradient(0, 0, OUT_W, OUT_H);
    g.addColorStop(0, '#16388a');
    g.addColorStop(1, '#0a1f4d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, OUT_W, OUT_H);
  }

  ctx.save();
  applyPlacement(ctx, placement, original.width, original.height);
  ctx.imageSmoothingQuality = 'high';
  if (removeBackground) {
    if (tool !== 'move') {
      ctx.globalAlpha = 0.3;
      ctx.drawImage(original, 0, 0);
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(figure, 0, 0);
    if (highlight) {
      ctx.globalAlpha = 0.45;
      ctx.drawImage(highlight.canvas, highlight.x, highlight.y, highlight.w, highlight.h);
      ctx.globalAlpha = 1;
    }
  } else {
    ctx.drawImage(original, 0, 0);
  }
  ctx.restore();

  // Lo que queda fuera de la foto, oscurecido; el marco, con una línea fina.
  ctx.fillStyle = 'rgba(2, 6, 23, 0.6)';
  ctx.beginPath();
  ctx.rect(-MARGIN, -MARGIN, STAGE_W, STAGE_H);
  ctx.rect(0, 0, OUT_W, OUT_H);
  ctx.fill('evenodd');
  const line = (1.5 * dpr) / k;
  ctx.lineWidth = line;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.strokeRect(0, 0, OUT_W, OUT_H);

  if (moving) {
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    for (const f of [1 / 3, 2 / 3]) {
      ctx.moveTo(OUT_W * f, 0);
      ctx.lineTo(OUT_W * f, OUT_H);
      ctx.moveTo(0, OUT_H * f);
      ctx.lineTo(OUT_W, OUT_H * f);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const g = scene.gesture;
  if (g?.kind === 'lasso' && g.path.length > 1) {
    const erasing = g.stroke.mode === 'erase';
    ctx.beginPath();
    ctx.moveTo(g.path[0]!.x, g.path[0]!.y);
    for (const q of g.path) ctx.lineTo(q.x, q.y);
    ctx.closePath();
    ctx.fillStyle = erasing ? 'rgba(239, 68, 68, 0.18)' : 'rgba(255, 255, 255, 0.16)';
    ctx.fill();
    ctx.lineWidth = line * 2.2;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.stroke();
    ctx.lineWidth = line;
    ctx.setLineDash([6 * line, 4 * line]);
    ctx.strokeStyle = erasing ? 'rgba(254, 202, 202, 0.95)' : 'rgba(255, 255, 255, 0.95)';
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (cursor && (tool === 'erase' || tool === 'restore') && removeBackground && shape === 'brush') {
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, brush, 0, Math.PI * 2);
    ctx.lineWidth = line * 2.2;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.stroke();
    ctx.lineWidth = line;
    ctx.strokeStyle = tool === 'erase' ? 'rgba(254, 202, 202, 0.95)' : 'rgba(255, 255, 255, 0.95)';
    ctx.stroke();
  }
}

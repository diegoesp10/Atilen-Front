<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { personAt, type CutOut } from '@/utils/figureCutout';
import PhotoControls from './photo-editor/PhotoControls.vue';
import {
  boxMoved,
  clamp,
  MARGIN,
  MAX_ROTATION,
  MIN_LASSO_AREA,
  OUT_H,
  OUT_W,
  polygonArea,
  STAGE_H,
  STAGE_W,
  type Gesture,
  type Point,
  type Shape,
  type Stroke,
  type Tool,
} from './photo-editor/photoEditor';
import { drawStage } from './photo-editor/photoPaint';
import { useCutoutMask } from './photo-editor/useCutoutMask';
import { usePhotoPlacement } from './photo-editor/usePhotoPlacement';

// Editor de la foto de la ficha: se arrastra con el ratón o el dedo dentro del marco 4:5 (lo que queda fuera se ve
// oscurecido), la rueda o pellizcar cambian el tamaño y los deslizadores afinan tamaño y giro. El recorte automático se
// puede retocar a mano —con un pincel o rodeando con el lazo lo que sobra o lo que se comió— y elegir a qué personas de
// la foto se deja. Todo pasa en el navegador; solo se sube el resultado (`exportBlob`).
const props = defineProps<{ cut: CutOut }>();

const stage = ref<HTMLCanvasElement | null>(null);
const tool = ref<Tool>('move');
const shape = ref<Shape>('brush');
const removeBackground = ref(props.cut.figureFound);
const brush = ref(28);
const moving = ref(false);

// La máscara (las personas elegidas y los retoques, con su historial) y el encuadre: los dos piden volver a pintar.
const cutout = useCutoutMask(props.cut, schedule);
const { state, figureBounds, canUndo, canRedo, leftOut } = cutout;
const framer = usePhotoPlacement(cutout.W, cutout.H, schedule);
const { placement, framing, zoom, frameCenter, zoomAround, rotateAround, flip, setZoom, setRotation, toImage } = framer;

const pointers = new Map<number, Point>();
let gesture: Gesture | null = null;
let cursor: Point | null = null;
let hovered: number | null = null;
let frame = 0;
let resizer: ResizeObserver | null = null;

const brushTool = computed(() => tool.value === 'erase' || tool.value === 'restore');
const notice = computed(() => {
  if (!removeBackground.value) return null;
  if (leftOut.value === 1) return 'Hay otra persona en la foto que no sale en tu ficha: con «Personas» puedes tocarla para dejarla.';
  if (leftOut.value > 1) return `Hay ${leftOut.value} personas más en la foto que no salen en tu ficha: con «Personas» puedes tocarlas para dejarlas.`;
  // Dos personas que se tocan son una sola mancha para el recorte: solo se nota en lo ancha que sale la figura. En cuanto
  // se retoca a mano, sobra el consejo (también avisaría de más con los brazos abiertos).
  const box = figureBounds.value;
  if (box && box.w > box.h * 1.35 && !state.value.strokes.length) return 'Si sale alguien pegado a ti, elige «Borrar» con el «Lazo» y rodéalo: se quita de una vez.';
  return null;
});
const cursorClass = computed(() => {
  if (tool.value === 'move' || !removeBackground.value) return moving.value ? 'cursor-grabbing' : 'cursor-grab';
  if (tool.value === 'people') return 'cursor-pointer';
  return shape.value === 'lasso' ? 'cursor-crosshair' : 'cursor-none';
});

function schedule() {
  if (!frame) frame = requestAnimationFrame(draw);
}

// ---- Retoques: mientras el usuario no toque el encuadre, cada cambio de la máscara vuelve a encuadrar.

function undo() {
  if (cutout.undo() && !framing.byHand) fit();
}

function redo() {
  if (cutout.redo() && !framing.byHand) fit();
}

function autoCutout() {
  cutout.autoCutout();
  if (!framing.byHand) fit();
}

function togglePerson(id: number) {
  cutout.togglePerson(id);
  if (!framing.byHand) fit();
}

function finishStroke(stroke: Stroke) {
  const before = figureBounds.value;
  cutout.addStroke(stroke);
  // Un retoque pequeño no mueve la foto; quitar a alguien entero con el lazo sí la vuelve a encuadrar.
  if (!framing.byHand && boxMoved(before, figureBounds.value)) fit();
}

// ---- Encuadre automático: a la figura recortada (varias personas, que quepan todas) o, con el fondo, a la foto entera.
function fit() {
  const box = removeBackground.value ? figureBounds.value : null;
  framer.fit(box, box !== null && cutout.keptPeople() > 1);
}

// ---- Dibujo del lienzo de trabajo.

function draw() {
  frame = 0;
  const canvas = stage.value;
  if (!canvas?.clientWidth) return;
  cutout.ensureFigure();
  drawStage(canvas, {
    original: props.cut.original,
    figure: cutout.figure,
    removeBackground: removeBackground.value,
    tool: tool.value,
    shape: shape.value,
    brush: brush.value,
    placement,
    highlight: removeBackground.value && tool.value === 'people' && hovered !== null ? cutout.highlight(hovered, state.value.kept.includes(hovered)) : null,
    moving: moving.value,
    gesture,
    cursor,
  });
}

// ---- Ratón, dedos y teclado.

function toOutput(e: { clientX: number; clientY: number }): Point {
  const r = stage.value!.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * STAGE_W - MARGIN, y: ((e.clientY - r.top) / r.height) * STAGE_H - MARGIN };
}

function startPinch() {
  const [a, b] = [...pointers.entries()];
  if (!a || !b) return;
  if (gesture?.kind === 'stroke') cutout.rebuildMask();
  gesture = {
    kind: 'pinch',
    ids: [a[0], b[0]],
    dist: Math.max(1, Math.hypot(b[1].x - a[1].x, b[1].y - a[1].y)),
    angle: (Math.atan2(b[1].y - a[1].y, b[1].x - a[1].x) * 180) / Math.PI,
    mid: { x: (a[1].x + b[1].x) / 2, y: (a[1].y + b[1].y) / 2 },
    from: { ...placement },
  };
  moving.value = true;
}

function updatePinch(g: Extract<Gesture, { kind: 'pinch' }>) {
  const a = pointers.get(g.ids[0]);
  const b = pointers.get(g.ids[1]);
  if (!a || !b) return;
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  let turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI - g.angle;
  if (turn > 180) turn -= 360;
  if (turn < -180) turn += 360;
  let rotation = clamp(g.from.rotation + turn, -MAX_ROTATION, MAX_ROTATION);
  if (Math.abs(rotation) < 3) rotation = 0;
  framing.byHand = true;
  Object.assign(placement, g.from);
  zoomAround(g.mid, g.from.scale * (dist / g.dist));
  rotateAround(g.mid, rotation);
  placement.x += (a.x + b.x) / 2 - g.mid.x;
  placement.y += (a.y + b.y) / 2 - g.mid.y;
}

function onPointerDown(e: PointerEvent) {
  const canvas = stage.value;
  if (!canvas) return;
  canvas.setPointerCapture(e.pointerId);
  canvas.focus({ preventScroll: true });
  const p = toOutput(e);
  pointers.set(e.pointerId, p);
  cursor = p;
  if (pointers.size === 2) {
    startPinch();
    return;
  }
  if (pointers.size > 2) return;
  const panButton = e.button === 1 || e.button === 2;
  if (tool.value === 'move' || panButton || !removeBackground.value) {
    gesture = { kind: 'pan', last: p };
    moving.value = true;
  } else if (brushTool.value) {
    const at = toImage(p);
    const mode = tool.value === 'erase' ? 'erase' : 'restore';
    if (shape.value === 'lasso') {
      gesture = { kind: 'lasso', stroke: { mode, shape: 'lasso', radius: 0, points: [at.x, at.y] }, path: [p] };
    } else {
      const stroke: Stroke = { mode, shape: 'brush', radius: brush.value / placement.scale, points: [at.x, at.y] };
      gesture = { kind: 'stroke', stroke };
      cutout.paintLive(stroke, 0);
    }
  } else {
    gesture = { kind: 'tap', start: p, moved: false };
  }
  schedule();
}

function onPointerMove(e: PointerEvent) {
  const p = toOutput(e);
  cursor = p;
  if (!pointers.has(e.pointerId)) {
    if (tool.value === 'people' && removeBackground.value) {
      const at = toImage(p);
      hovered = personAt(props.cut, at.x, at.y);
    }
    schedule();
    return;
  }
  pointers.set(e.pointerId, p);
  const g = gesture;
  if (!g) return;
  if (g.kind === 'pan') {
    if (p.x !== g.last.x || p.y !== g.last.y) framing.byHand = true;
    placement.x += p.x - g.last.x;
    placement.y += p.y - g.last.y;
    g.last = p;
  } else if (g.kind === 'pinch') {
    updatePinch(g);
  } else if (g.kind === 'stroke') {
    const at = toImage(p);
    const from = g.stroke.points.length;
    g.stroke.points.push(at.x, at.y);
    cutout.paintLive(g.stroke, from);
  } else if (g.kind === 'lasso') {
    const last = g.path[g.path.length - 1]!;
    if (Math.hypot(p.x - last.x, p.y - last.y) >= 3) {
      g.path.push(p);
      const at = toImage(p);
      g.stroke.points.push(at.x, at.y);
    }
  } else if (Math.hypot(p.x - g.start.x, p.y - g.start.y) > 8) {
    g.moved = true;
  }
  schedule();
}

function endPointer(e: PointerEvent, cancelled: boolean) {
  if (!pointers.delete(e.pointerId)) return;
  const g = gesture;
  if (g?.kind === 'stroke') {
    if (cancelled) cutout.rebuildMask();
    else finishStroke(g.stroke);
  } else if (g?.kind === 'lasso') {
    if (!cancelled && polygonArea(g.path) >= MIN_LASSO_AREA) {
      cutout.paintLassoNow(g.stroke);
      finishStroke(g.stroke);
    }
  } else if (g?.kind === 'tap' && !g.moved && !cancelled) {
    const at = toImage(toOutput(e));
    const id = personAt(props.cut, at.x, at.y);
    if (id !== null) togglePerson(id);
  }
  if (g?.kind === 'pinch' && pointers.size === 1 && tool.value === 'move') {
    gesture = { kind: 'pan', last: [...pointers.values()][0]! };
  } else if (pointers.size === 0 || g?.kind !== 'pinch') {
    gesture = null;
    moving.value = false;
  }
  schedule();
}

function onPointerLeave() {
  if (pointers.size) return;
  cursor = null;
  hovered = null;
  schedule();
}

function onWheel(e: WheelEvent) {
  framing.byHand = true;
  const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
  zoomAround(toOutput(e), placement.scale * factor);
}

function onKeydown(e: KeyboardEvent) {
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) redo();
    else undo();
    return;
  }
  if (mod && e.key.toLowerCase() === 'y') {
    e.preventDefault();
    redo();
    return;
  }
  if (e.key === '[' || e.key === ']') {
    brush.value = clamp(brush.value + (e.key === ']' ? 4 : -4), 6, 90);
    schedule();
    return;
  }
  if (e.target !== stage.value) return;
  const step = e.shiftKey ? 25 : 5;
  const moves: Record<string, Point> = { ArrowLeft: { x: -step, y: 0 }, ArrowRight: { x: step, y: 0 }, ArrowUp: { x: 0, y: -step }, ArrowDown: { x: 0, y: step } };
  const move = moves[e.key];
  if (move) {
    e.preventDefault();
    framing.byHand = true;
    placement.x += move.x;
    placement.y += move.y;
    schedule();
  } else if (e.key === '+' || e.key === '=') {
    e.preventDefault();
    framing.byHand = true;
    zoomAround(frameCenter, placement.scale * 1.1);
  } else if (e.key === '-') {
    e.preventDefault();
    framing.byHand = true;
    zoomAround(frameCenter, placement.scale / 1.1);
  }
}

function setTool(value: Tool) {
  tool.value = value;
  hovered = null;
  if (value !== 'move' && !removeBackground.value) setRemoveBackground(true);
  else schedule();
}

function setShape(value: Shape) {
  shape.value = value;
  schedule();
}

function setRemoveBackground(value: boolean) {
  removeBackground.value = value;
  if (!value) tool.value = 'move';
  if (!framing.byHand) fit();
  else schedule();
}

async function exportBlob(): Promise<Blob> {
  cutout.ensureFigure();
  const out = document.createElement('canvas');
  out.width = OUT_W;
  out.height = OUT_H;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  framer.applyPlacement(ctx);
  ctx.drawImage(removeBackground.value ? cutout.figure : props.cut.original, 0, 0);
  const encode = (type: string, quality?: number) => new Promise<Blob | null>((resolve) => out.toBlob(resolve, type, quality));
  let blob = await encode('image/png');
  if (blob && blob.size > 2.8 * 1024 * 1024) blob = await encode('image/webp', 0.9);
  if (!blob) throw new Error('el navegador no ha podido generar la imagen');
  return blob;
}

defineExpose({ exportBlob });

onMounted(() => {
  cutout.rebuildMask();
  fit();
  if (stage.value) {
    resizer = new ResizeObserver(schedule);
    resizer.observe(stage.value);
  }
});

onBeforeUnmount(() => {
  resizer?.disconnect();
  if (frame) cancelAnimationFrame(frame);
  cutout.dispose();
});
</script>

<template>
  <div class="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,24rem)_1fr]" @keydown="onKeydown">
    <div class="min-w-0">
      <canvas
        ref="stage"
        tabindex="0"
        class="block w-full touch-none select-none rounded-xl border border-line shadow-card outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
        :class="cursorClass"
        :style="{ aspectRatio: `${STAGE_W} / ${STAGE_H}` }"
        role="img"
        aria-label="Tu foto dentro del marco de la ficha: arrástrala para colocarla; con las flechas también se mueve"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="endPointer($event, false)"
        @pointercancel="endPointer($event, true)"
        @pointerleave="onPointerLeave"
        @wheel.prevent="onWheel"
        @contextmenu.prevent
      />
      <div class="mt-2 flex flex-wrap items-center justify-center gap-1">
        <button type="button" class="btn-ghost px-2.5" :disabled="!canUndo" title="Deshacer (Ctrl+Z)" aria-label="Deshacer" @click="undo">
          <Icon icon="arrow-rotate-left" class="h-4 w-4" />
        </button>
        <button type="button" class="btn-ghost px-2.5" :disabled="!canRedo" title="Rehacer (Ctrl+Y)" aria-label="Rehacer" @click="redo">
          <Icon icon="arrow-rotate-right" class="h-4 w-4" />
        </button>
        <button type="button" class="btn-ghost px-2.5" title="Darle la vuelta (espejo)" aria-label="Darle la vuelta" @click="flip">
          <Icon icon="left-right" class="h-4 w-4" />
        </button>
        <button type="button" class="btn-ghost px-2.5" title="Volver a encuadrar" aria-label="Volver a encuadrar" @click="fit">
          <Icon icon="crosshairs" class="h-4 w-4" />
        </button>
        <button type="button" class="btn-ghost px-2.5" :disabled="!cut.figureFound" title="Volver al recorte automático" aria-label="Volver al recorte automático" @click="autoCutout">
          <Icon icon="wand-magic-sparkles" class="h-4 w-4" />
        </button>
      </div>
    </div>

    <PhotoControls
      v-model:brush="brush"
      :tool="tool"
      :shape="shape"
      :remove-background="removeBackground"
      :notice="notice"
      :zoom="zoom"
      :rotation="placement.rotation"
      @tool="setTool"
      @shape="setShape"
      @remove-background="setRemoveBackground"
      @zoom="setZoom"
      @rotation="setRotation"
    />
  </div>
</template>

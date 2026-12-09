import { computed, shallowRef } from 'vue';
import { figureBox, initialKept, keptMask, wholePeople, withFragments, type Box, type CutOut } from '@/utils/figureCutout';
import { HISTORY, remember, type Highlight, type MaskState, type Stroke } from './photoEditor';
import { buildHighlight, paintBrush, paintLasso, paintStroke } from './photoPaint';

/**
 * La máscara del recorte: la de partida (las personas elegidas) más los retoques, que se pueden deshacer y rehacer, y la
 * foto ya recortada con ella (`figure`). `changed` avisa de que hay que volver a pintar el lienzo de trabajo.
 */
export function useCutoutMask(cut: CutOut, changed: () => void) {
  const W = cut.original.width;
  const H = cut.original.height;
  const state = shallowRef<MaskState>({ kept: [...initialKept(cut)], strokes: [] });
  const undoStack = shallowRef<MaskState[]>([]);
  const redoStack = shallowRef<MaskState[]>([]);
  // Lo que queda en la máscara después de cada retoque: para encuadrar y para avisar si sale alguien pegado.
  const figureBounds = shallowRef<Box | null>(null);

  const mask = document.createElement('canvas');
  mask.width = W;
  mask.height = H;
  const figure = document.createElement('canvas');
  figure.width = W;
  figure.height = H;
  const baseMasks = new Map<string, HTMLCanvasElement>();
  const highlights = new Map<string, Highlight>();
  let figureDirty = true;

  const canUndo = computed(() => undoStack.value.length > 0);
  const canRedo = computed(() => redoStack.value.length > 0);
  const leftOut = computed(() => wholePeople(cut).filter((p) => !state.value.kept.includes(p.id)).length);
  /** Cuántas personas enteras se dejan en la foto. */
  const keptPeople = () => {
    const kept = new Set(state.value.kept);
    return wholePeople(cut).filter((p) => kept.has(p.id)).length;
  };

  function baseMask(kept: number[]): HTMLCanvasElement {
    const key = [...kept].sort((a, b) => a - b).join(',');
    let base = baseMasks.get(key);
    if (!base) {
      base = keptMask(cut, new Set(kept));
      remember(baseMasks, key, base);
    }
    return base;
  }

  function maskChanged() {
    figureDirty = true;
    figureBounds.value = figureBox(mask);
    changed();
  }

  function rebuildMask() {
    const ctx = mask.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(baseMask(state.value.kept), 0, 0);
    for (const stroke of state.value.strokes) paintStroke(ctx, stroke);
    maskChanged();
  }

  function refreshFigure() {
    const ctx = figure.getContext('2d')!;
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(cut.original, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    figureDirty = false;
  }

  /** La foto recortada, al día con la máscara. */
  function ensureFigure() {
    if (figureDirty) refreshFigure();
  }

  // El trazo de pincel se pinta en la máscara mientras se hace (desde el punto `from`); el lazo, al soltarlo.
  function paintLive(stroke: Stroke, from: number) {
    paintBrush(mask.getContext('2d')!, stroke, from);
    figureDirty = true;
  }
  function paintLassoNow(stroke: Stroke) {
    paintLasso(mask.getContext('2d')!, stroke);
  }

  // Con rebuild = false la máscara ya lleva el cambio (el trazo se pinta mientras se hace).
  function commit(next: MaskState, rebuild = true) {
    undoStack.value = [...undoStack.value, state.value].slice(-HISTORY);
    redoStack.value = [];
    state.value = next;
    if (rebuild) rebuildMask();
    else maskChanged();
  }

  /** Deshace el último retoque; false si no había nada que deshacer. */
  function undo() {
    const previous = undoStack.value.at(-1);
    if (!previous) return false;
    undoStack.value = undoStack.value.slice(0, -1);
    redoStack.value = [...redoStack.value, state.value];
    state.value = previous;
    rebuildMask();
    return true;
  }

  /** Rehace lo último deshecho; false si no había nada que rehacer. */
  function redo() {
    const next = redoStack.value.at(-1);
    if (!next) return false;
    redoStack.value = redoStack.value.slice(0, -1);
    undoStack.value = [...undoStack.value, state.value];
    state.value = next;
    rebuildMask();
    return true;
  }

  /** Vuelve al recorte automático, sin retoques (se puede deshacer). */
  function autoCutout() {
    commit({ kept: [...initialKept(cut)], strokes: [] });
  }

  function togglePerson(id: number) {
    const whole = new Set(wholePeople(cut).map((p) => p.id));
    const kept = new Set(state.value.kept);
    if (kept.has(id)) {
      kept.delete(id);
      // Sus trozos sueltos se van con ella, salvo los que caen junto a otra persona que se queda.
      if (whole.has(id)) {
        const others = withFragments(cut, new Set([...kept].filter((k) => whole.has(k))));
        for (const f of withFragments(cut, new Set([id]))) if (!others.has(f)) kept.delete(f);
      }
    } else {
      kept.add(id);
      if (whole.has(id)) for (const f of withFragments(cut, new Set([id]))) kept.add(f);
    }
    commit({ kept: [...kept], strokes: state.value.strokes });
  }

  /** Apunta un retoque ya pintado en la máscara. */
  function addStroke(stroke: Stroke) {
    commit({ kept: state.value.kept, strokes: [...state.value.strokes, stroke] }, false);
  }

  function highlight(id: number, removing: boolean): Highlight {
    const key = `${id}:${removing}`;
    let hl = highlights.get(key);
    if (!hl) {
      hl = buildHighlight(cut, id, removing);
      remember(highlights, key, hl);
    }
    return hl;
  }

  function dispose() {
    baseMasks.clear();
    highlights.clear();
  }

  return {
    W, H, state, figureBounds, figure, canUndo, canRedo, leftOut, keptPeople,
    rebuildMask, ensureFigure, paintLive, paintLassoNow, undo, redo, autoCutout, togglePerson, addStroke, highlight, dispose,
  };
}

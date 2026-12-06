import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { LOADER_MIN_MS } from '@/utils/loaderTiming';

export interface LoadingTask {
  id: number;
  label: string;
}

// Qué está cargando la app en cada momento (peticiones a la API y navegaciones), con su descripción: la barra
// superior se ve mientras haya alguna y enseña la última que empezó.
//
// También qué indicadores de carga hay en la página (LoadingState) y cuándo se pintaron: mientras haya alguno, la barra
// no repite su etiqueta, y una lectura que llega antes de que lleven LOADER_MIN_MS a la vista espera lo que falta
// (api/http.ts), para que ninguno aparezca y desaparezca de golpe.
export const useLoadingStore = defineStore('loading', () => {
  const tasks = ref<LoadingTask[]>([]);
  const navigating = ref(false);
  let next = 1;

  const active = computed(() => tasks.value.length > 0 || navigating.value);
  const pending = computed(() => tasks.value.length);
  const current = computed<string | null>(() => tasks.value.at(-1)?.label ?? (navigating.value ? 'Abriendo la página' : null));

  function start(label = 'Cargando'): number {
    const id = next++;
    tasks.value = [...tasks.value, { id, label }];
    return id;
  }

  function finish(id: number) {
    tasks.value = tasks.value.filter((t) => t.id !== id);
  }

  // Indicador → momento en que se pintó (performance.now), o null si aún no ha llegado a verse.
  const placeholders = new Map<number, number | null>();
  const placeholderCount = ref(0);

  function addPlaceholder(): number {
    const id = next++;
    placeholders.set(id, null);
    placeholderCount.value = placeholders.size;
    return id;
  }

  function placeholderPainted(id: number, at: number) {
    if (placeholders.has(id)) placeholders.set(id, at);
  }

  function removePlaceholder(id: number) {
    placeholders.delete(id);
    placeholderCount.value = placeholders.size;
  }

  /** Lo que tiene que esperar una respuesta para que ningún indicador a la vista se vaya antes de LOADER_MIN_MS. */
  function holdMs(now = performance.now()): number {
    let wait = 0;
    for (const at of placeholders.values()) if (at !== null) wait = Math.max(wait, at + LOADER_MIN_MS - now);
    return wait;
  }

  return {
    tasks,
    navigating,
    active,
    pending,
    current,
    start,
    finish,
    placeholderCount,
    addPlaceholder,
    placeholderPainted,
    removePlaceholder,
    holdMs,
  };
});

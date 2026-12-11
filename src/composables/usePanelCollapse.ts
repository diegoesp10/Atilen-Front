import { computed, onBeforeUnmount, onMounted, ref, toValue, useId, watch, type MaybeRefOrGetter, type Ref } from 'vue';

/** El evento que abre el panel plegado que contiene un elemento: lo lanza `expandPanelOf` y lo escucha cada panel. */
export const PANEL_EXPAND_EVENT = 'atilen:panel-expand';

const STORAGE_PREFIX = 'tt.panel.';

/**
 * Abre los paneles plegados que contienen este elemento (sube por el árbol, así que también los de fuera), antes de
 * llevar el foco o el scroll a algo de dentro: lo plegado no se puede enfocar.
 */
export function expandPanelOf(element: Element | null | undefined): void {
  element?.dispatchEvent(new CustomEvent(PANEL_EXPAND_EVENT, { bubbles: true }));
}

/**
 * Un panel que se pliega y se despliega con su título. Con `key`, se pliega y se recuerda en este navegador
 * (`tt.panel.<key>`, de las preferencias: solo se guarda plegado); sin ella, siempre abierto y sin botón. Se abre solo
 * cuando alguien lo pide con `expandPanelOf` o cuando la dirección apunta a algo de dentro (`#nombrar-tecnico`).
 */
export function usePanelCollapse(key: MaybeRefOrGetter<string | null | undefined>, root: Ref<HTMLElement | null>) {
  const bodyId = useId();
  const collapsible = computed(() => !!toValue(key));
  const open = ref(true);

  watch(
    () => toValue(key),
    (current) => {
      open.value = current ? readOpen(current) : true;
    },
    { immediate: true },
  );

  function setOpen(value: boolean) {
    open.value = value;
    const current = toValue(key);
    if (current) writeOpen(current, value);
  }
  const toggle = () => setOpen(!open.value);
  const expand = () => {
    if (!open.value) setOpen(true);
  };

  function revealHashTarget() {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    if (target && root.value?.contains(target)) expand();
  }

  onMounted(() => {
    root.value?.addEventListener(PANEL_EXPAND_EVENT, expand);
    window.addEventListener('hashchange', revealHashTarget);
    revealHashTarget();
  });
  onBeforeUnmount(() => {
    root.value?.removeEventListener(PANEL_EXPAND_EVENT, expand);
    window.removeEventListener('hashchange', revealHashTarget);
  });

  return { collapsible, open, toggle, expand, bodyId };
}

function readOpen(key: string): boolean {
  try {
    return localStorage.getItem(STORAGE_PREFIX + key) !== '0';
  } catch {
    return true;
  }
}

function writeOpen(key: string, open: boolean) {
  try {
    if (open) localStorage.removeItem(STORAGE_PREFIX + key);
    else localStorage.setItem(STORAGE_PREFIX + key, '0');
  } catch {
    // Sin almacenamiento, al recargar vuelve a salir abierto.
  }
}

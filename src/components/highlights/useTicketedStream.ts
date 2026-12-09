import { ref, watch } from 'vue';
import { errorMessage } from '@/api/http';

/**
 * El enlace del reproductor de un recorte que se ve con ticket (el reproductor no puede mandar el JWT): lo pide al abrir la
 * ventana, lo olvida al cerrarla o al cambiar de recorte y descarta la respuesta de una petición que ya no toca.
 */
export function useTicketedStream(open: () => boolean, id: () => string | null, streamUrl: (id: string) => Promise<string>) {
  const src = ref<string | null>(null);
  const error = ref<string | null>(null);
  const loading = ref(false);

  let request = 0;
  async function load() {
    const target = id();
    if (!target) return;
    const mine = ++request;
    loading.value = true;
    error.value = null;
    try {
      const url = await streamUrl(target);
      if (mine === request) src.value = url;
    } catch (e) {
      if (mine === request) error.value = errorMessage(e);
    } finally {
      if (mine === request) loading.value = false;
    }
  }

  watch(() => [open(), id()] as const, ([isOpen]) => {
    request++;
    src.value = null;
    error.value = null;
    loading.value = false;
    if (isOpen) void load();
  }, { immediate: true });

  return { src, error, loading, reload: load };
}

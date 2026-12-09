import { computed, ref, type Ref } from 'vue';
import { adminApi } from '@/api/admin';
import { ApiError, errorMessage } from '@/api/http';
import { confirmDialog } from '@/composables/useConfirm';
import type { VideoStorageCheckDto } from '@/types/api';
import { formatBytes } from '@/utils/format';

/**
 * La revisión del almacén: recorrerlo, elegir los archivos sobrantes que se pueden borrar (los de más de 24 horas) y
 * borrarlos tras confirmarlo. La revisión (`check`) es de quien la enseña, que también saca de ella dónde se guardan.
 */
export function useStorageCheck(token: () => string, check: Ref<VideoStorageCheckDto | null>, onUnauthorized: () => void) {
  const checking = ref(false);
  const checkError = ref<string | null>(null);
  const selected = ref<Set<string>>(new Set());
  const deleting = ref(false);
  const deletedNote = ref<string | null>(null);

  function fail(e: unknown) {
    if (e instanceof ApiError && e.status === 401) onUnauthorized();
    else checkError.value = errorMessage(e);
  }

  async function runCheck() {
    checking.value = true;
    checkError.value = null;
    deletedNote.value = null;
    try {
      check.value = await adminApi.checkVideoStorage(token());
      selected.value = new Set();
    } catch (e) {
      fail(e);
    } finally {
      checking.value = false;
    }
  }

  const deletable = computed(() => check.value?.orphans.filter((o) => o.canDelete) ?? []);
  const allSelected = computed(() => deletable.value.length > 0 && deletable.value.every((o) => selected.value.has(o.key)));
  const selectedBytes = computed(() => deletable.value.filter((o) => selected.value.has(o.key)).reduce((sum, o) => sum + o.sizeBytes, 0));
  function toggle(key: string) {
    const next = new Set(selected.value);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    selected.value = next;
  }
  function toggleAll() {
    selected.value = allSelected.value ? new Set() : new Set(deletable.value.map((o) => o.key));
  }

  async function deleteSelected() {
    const keys = [...selected.value];
    if (keys.length === 0) return;
    const ok = await confirmDialog({
      title: keys.length === 1 ? '¿Borrar el archivo sobrante?' : `¿Borrar ${keys.length} archivos sobrantes?`,
      message: `Se borran del almacén (${formatBytes(selectedBytes.value)}) y no se pueden recuperar. Antes se vuelve a comprobar cada uno: si alguno tiene vídeo ahora, se deja.`,
      confirmLabel: 'Borrar',
      danger: true,
    });
    if (!ok) return;
    deleting.value = true;
    checkError.value = null;
    try {
      const result = await adminApi.deleteOrphanVideoFiles(token(), keys);
      await runCheck();
      deletedNote.value =
        `${result.deleted === 1 ? 'Borrado 1 archivo' : `Borrados ${result.deleted} archivos`} (${formatBytes(result.freedBytes)}).` +
        (result.skipped.length ? ` ${result.skipped.length === 1 ? 'Uno no se ha borrado' : `${result.skipped.length} no se han borrado`}: ya no estaban, ahora tienen vídeo o son de las últimas 24 horas.` : '');
    } catch (e) {
      fail(e);
    } finally {
      deleting.value = false;
    }
  }

  return { checking, checkError, selected, deleting, deletedNote, runCheck, deletable, allSelected, selectedBytes, toggle, toggleAll, deleteSelected };
}

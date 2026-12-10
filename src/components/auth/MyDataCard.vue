<script setup lang="ts">
import { ref } from 'vue';
import { api } from '@/api';
import { ApiError, errorMessage } from '@/api/http';
import { myDataFileName, saveMyData } from '@/components/auth/myData';
import InfoTip from '@/components/ui/InfoTip.vue';
import { useToast } from '@/composables/useToast';

/**
 * «Tus datos» de cualquier cuenta (club, cuerpo técnico o jugador): descarga una copia de todo lo que Atilen guarda de ella
 * (derechos de acceso y portabilidad del RGPD), en un ZIP con los datos, sus ficheros y un LEEME que lo explica. El
 * resultado lo dice un aviso flotante; si aún no se puede (una descarga cada 5 minutos), también.
 */
const TOAST_KEY = 'my-data';

const toast = useToast();
const downloading = ref(false);

async function download() {
  downloading.value = true;
  try {
    const content = await api.auth.exportMyData();
    const fileName = myDataFileName(new Date());
    saveMyData(content, fileName);
    toast.success('Dentro, LEEME.txt explica qué es cada cosa.', { title: `Descargado: ${fileName}`, key: TOAST_KEY });
  } catch (error) {
    if (error instanceof ApiError && error.code === 'privacy.export_too_soon') toast.warning(errorMessage(error), { key: TOAST_KEY });
    else toast.error(errorMessage(error), { title: 'No se han podido descargar tus datos', key: TOAST_KEY });
  } finally {
    downloading.value = false;
  }
}
</script>

<template>
  <section class="card" data-testid="my-data-card">
    <div class="flex items-center gap-2">
      <h2 class="flex items-center gap-2 text-lg font-bold text-slate-900"><Icon icon="shield-halved" class="h-4 w-4 text-slate-500" />Tus datos</h2>
      <InfoTip label="Qué va en la descarga">
        Un ZIP con datos.json (tu cuenta, tu perfil, tu licencia y sus pagos, tus plantillas, tus pases, tus avisos, tus sesiones y lo
        demás que Atilen guarda de ti, en un formato que otro servicio puede leer), tu foto, tus documentos (los de tus titulaciones o
        tus lesiones) y LEEME.txt, que explica cada parte. Los vídeos van como lista: se ven y se descargan en Atilen. Se puede
        descargar una vez cada 5 minutos.
      </InfoTip>
    </div>
    <p class="mt-1 max-w-2xl text-sm text-slate-500">Descarga una copia de todo lo que Atilen guarda de tu cuenta.</p>

    <button type="button" class="btn-secondary mt-4" :disabled="downloading" @click="download">
      <Icon icon="download" class="mr-1.5 h-3.5 w-3.5" />{{ downloading ? 'Preparando la descarga…' : 'Descargar mis datos' }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Badge from '@/components/ui/Badge.vue';
import { fixture, passRequestTone } from '@/components/passes/passes';
import type { ClubPassRequestDto } from '@/types/api';
import { formatKickoff, passContents, passRequestStatusLabels } from '@/utils/format';
import { approvePriceInvalid, type ApproveForm } from './clubPasses';

/**
 * «Solicitudes»: las pendientes, cada una con su formulario para aprobarla, y las decididas. La solicitud que se está
 * aprobando y su formulario los guarda la página (usePassRequests), que es la que aprueba y rechaza.
 */
const props = defineProps<{ pending: ClubPassRequestDto[]; decided: ClubPassRequestDto[]; busy: string | null; freeOnly: string | null }>();
const emit = defineEmits<{ startApprove: [r: ClubPassRequestDto]; approve: [r: ClubPassRequestDto]; reject: [r: ClubPassRequestDto] }>();
const approving = defineModel<string | null>('approving', { required: true });
const form = defineModel<ApproveForm>('form', { required: true });

const formInvalid = computed(() => approvePriceInvalid(form.value.price, props.freeOnly));
</script>

<template>
  <section class="card">
    <h2 class="font-semibold text-slate-900">Pendientes</h2>
    <p class="mt-1 text-xs text-slate-500">
      Llegan de partidos jugados de vuestras plantillas abiertas a solicitudes. Al aprobar una se genera un pase que
      solo puede canjear quien la pidió; tú decides qué incluye y a qué precio.
    </p>
    <p v-if="pending.length === 0" class="mt-3 text-sm text-slate-500">No hay solicitudes pendientes.</p>
    <ul v-else class="mt-3 divide-y divide-slate-100">
      <li v-for="r in pending" :key="r.id" class="py-3 text-sm">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="font-medium text-slate-900">{{ r.requesterName }} pide {{ passContents(r.wantsSheet, r.wantsVideo).toLowerCase() }}</p>
            <p class="text-xs text-slate-500">{{ fixture(r.match) }} · {{ r.teamName }} · {{ formatKickoff(r.createdAt) }}</p>
            <p v-if="r.message" class="mt-1 rounded bg-surface-2 px-2 py-1 text-xs text-slate-700">«{{ r.message }}»</p>
          </div>
          <div v-if="approving !== r.id" class="flex gap-2">
            <button type="button" class="btn-primary btn-sm" @click="emit('startApprove', r)">Aprobar…</button>
            <button v-busy="busy === r.id" type="button" class="btn-ghost-danger btn-sm" :disabled="busy === r.id" @click="emit('reject', r)">Rechazar</button>
          </div>
        </div>

        <form v-if="approving === r.id" class="mt-3 space-y-3 rounded-lg border border-line bg-surface-2 p-3" @submit.prevent="emit('approve', r)">
          <div class="flex flex-wrap gap-x-5 gap-y-2 text-slate-800">
            <label class="flex items-center gap-2"><input v-model="form.sheet" type="checkbox" class="h-4 w-4 accent-brand-500" />Acta interna</label>
            <label class="flex items-center gap-2" :class="r.hasVideo ? '' : 'text-slate-400'" :title="r.hasVideo ? undefined : 'Todavía no hay vídeo de este partido'">
              <input v-model="form.video" type="checkbox" class="h-4 w-4 accent-brand-500" :disabled="!r.hasVideo" />Vídeo
            </label>
            <label class="flex items-center gap-2" :class="form.video ? '' : 'text-slate-400'">
              <input v-model="form.download" type="checkbox" class="h-4 w-4 accent-brand-500" :disabled="!form.video" />Permitir descargar el vídeo
            </label>
          </div>
          <div class="flex flex-wrap items-end gap-3">
            <div class="w-32">
              <label class="label" :for="`approve-price-${r.id}`">Precio (€)</label>
              <input :id="`approve-price-${r.id}`" v-model="form.price" type="text" inputmode="decimal" class="input tabular-nums" :class="formInvalid ? 'border-danger' : ''" :disabled="!!freeOnly" @input="form.touched = true" />
            </div>
            <button v-busy="busy === r.id" type="submit" class="btn-primary" :disabled="busy === r.id || formInvalid || (!form.sheet && !form.video)">Aprobar y generar el pase</button>
            <button type="button" class="btn-ghost" @click="approving = null">Cancelar</button>
          </div>
          <p class="text-xs text-slate-500">
            {{ freeOnly ? 'Gratis: sin la cuenta de cobro del club activa, el pase no puede tener precio.' : '0 = gratis. Lo paga al canjear el código, que verá en su página de pases.' }}
          </p>
        </form>
      </li>
    </ul>
  </section>

  <section class="card mt-6">
    <h2 class="font-semibold text-slate-900">Decididas</h2>
    <p v-if="decided.length === 0" class="mt-1 text-sm text-slate-500">Todavía ninguna.</p>
    <ul v-else class="mt-2 divide-y divide-slate-100">
      <li v-for="r in decided" :key="r.id" class="flex flex-wrap items-center justify-between gap-3 py-2 text-sm">
        <div class="min-w-0">
          <p class="text-slate-900">{{ r.requesterName }} · {{ passContents(r.wantsSheet, r.wantsVideo).toLowerCase() }}</p>
          <p class="text-xs text-slate-500">
            {{ fixture(r.match) }} · {{ r.teamName }}<template v-if="r.decidedAt"> · {{ formatKickoff(r.decidedAt) }}</template>
            <template v-if="r.passCode"> · pase <code class="font-figures tracking-widest">{{ r.passCode }}</code> {{ r.passRedeemed ? 'canjeado' : 'sin canjear' }}</template>
          </p>
        </div>
        <Badge :tone="passRequestTone[r.status]">{{ passRequestStatusLabels[r.status] }}</Badge>
      </li>
    </ul>
  </section>
</template>

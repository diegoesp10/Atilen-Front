<script setup lang="ts">
import GroundCard from '@/components/trainings/GroundCard.vue';
import GroundPicker from '@/components/trainings/GroundPicker.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import type { GroundDto, MatchCallUpDto, SquadGroundsDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';

// La cita: mientras se prepara, día, hora, un campo de la liga con su mapa (o un sitio alternativo escrito a mano) y las
// notas; con la lista fija, lo que se guardó.
defineProps<{
  callUp: MatchCallUpDto;
  editable: boolean;
  /** Los campos de la liga; null mientras se piden. */
  grounds: SquadGroundsDto | null;
  groundList: GroundDto[];
}>();
const date = defineModel<string>('date', { required: true });
const time = defineModel<string>('time', { required: true });
const groundId = defineModel<string | null>('groundId', { required: true });
const place = defineModel<string>('place', { required: true });
const notes = defineModel<string>('notes', { required: true });
</script>

<template>
  <section class="card">
    <h3 class="mb-2 font-semibold text-slate-900">Cita</h3>
    <template v-if="editable">
      <div class="grid grid-cols-[minmax(0,1fr)_5.5rem] gap-2">
        <div class="min-w-0">
          <label class="label" for="cu-date">Día</label>
          <input id="cu-date" v-model="date" type="date" class="input" />
        </div>
        <div class="min-w-0">
          <label class="label" for="cu-time">Hora</label>
          <input id="cu-time" v-model="time" type="time" class="input px-2" />
        </div>
      </div>
      <label class="label mt-2" for="cu-place">Lugar</label>
      <LoadingState v-if="!grounds" label="Cargando los campos" shape="lines" :count="1" class="py-2" />
      <GroundPicker
        v-else
        v-model:ground-id="groundId"
        v-model:place="place"
        :grounds="groundList"
        :home-ground-id="grounds.homeGroundId"
        :match-ground-id="callUp.matchGround?.id ?? null"
      />
      <label class="label mt-2" for="cu-notes">Notas</label>
      <textarea id="cu-notes" v-model="notes" rows="3" maxlength="1000" class="input" placeholder="Equipación, comida, qué llevar…"></textarea>
    </template>
    <template v-else>
      <p v-if="callUp.meetAt" class="text-sm text-slate-700">{{ formatKickoff(callUp.meetAt) }}</p>
      <p v-else class="text-sm text-slate-500">Sin hora de cita.</p>
      <GroundCard v-if="callUp.meetGround || callUp.meetPlace" :ground="callUp.meetGround" :place="callUp.meetPlace" class="mt-2" />
      <p v-if="callUp.notes" class="mt-2 whitespace-pre-line text-sm text-slate-700">{{ callUp.notes }}</p>
    </template>
  </section>
</template>

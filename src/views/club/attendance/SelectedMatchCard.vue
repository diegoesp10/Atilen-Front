<script setup lang="ts">
import { hasNoRival, ownCaption } from '@/components/attendance/ownMatch';
import TeamCrest from '@/components/teams/TeamCrest.vue';
import Badge from '@/components/ui/Badge.vue';
import type { BoxOfficeDto, MatchAttendanceDto } from '@/types/attendance';
import { formatDayHeading, formatMoney, formatTime } from '@/utils/format';
import { doorLinkAvailable, fixture, liveLink, number, result, type HeroState } from './clubAttendance';

/**
 * El partido elegido (o, sin elegir, el que toca): cuándo se juega, cómo va su taquilla y lo que se puede hacer con ella
 * (iniciar la recaudación, prepararla, volver a abrirla, el enlace de la puerta, apuntarla a mano o editar el partido).
 */
const props = defineProps<{
  selected: MatchAttendanceDto;
  heroState: HeroState | null;
  showTeamNames: boolean;
  currency: string;
  reopening: boolean;
  /** Se está pidiendo o cambiando el enlace de la puerta (`door`, con la ventana abierta). */
  doorBusy: boolean;
  door: BoxOfficeDto | null;
}>();
const emit = defineEmits<{ 'open-tickets': [mode: 'start' | 'prepare']; reopen: []; 'open-door': []; correct: []; 'edit-own': [] }>();

const money = (cents: number) => formatMoney(cents, props.currency);
</script>

<template>
  <section class="card scroll-mt-24">
    <div class="flex flex-wrap items-start gap-x-3 gap-y-2">
      <div class="flex shrink-0 items-center -space-x-1.5" aria-hidden="true">
        <TeamCrest :src="selected.match.homeTeam.crestUrl" :name="selected.match.homeTeam.name" :short-name="selected.match.homeTeam.shortName" size="md" />
        <TeamCrest v-if="!hasNoRival(selected.own)" :src="selected.match.awayTeam.crestUrl" :name="selected.match.awayTeam.name" :short-name="selected.match.awayTeam.shortName" size="md" />
      </div>
      <div class="min-w-0 flex-1 basis-48">
        <p class="text-xs font-semibold uppercase tracking-wide" :class="selected.isToday ? 'text-action' : 'text-slate-500'">
          {{ selected.isToday ? 'Hoy' : formatDayHeading(selected.match.kickoffAt) }} · {{ formatTime(selected.match.kickoffAt) }}
        </p>
        <h2 class="break-words font-display text-lg font-bold text-slate-900">
          {{ fixture(selected) }}<span v-if="result(selected)" class="ml-2 font-figures tabular-nums text-slate-600">{{ result(selected) }}</span>
        </h2>
        <p class="text-xs text-slate-500">
          <template v-if="selected.own">{{ ownCaption(selected.own) }}<template v-if="selected.match.venue"> · {{ selected.match.venue }}</template></template>
          <template v-else-if="selected.match.matchday > 0">Jornada {{ selected.match.matchday }}</template><template v-if="showTeamNames"> · {{ selected.teamName }}</template>
        </p>
      </div>
      <Badge v-if="heroState === 'open'" tone="green"><span class="mr-1.5 inline-block h-2 w-2 animate-pulse rounded-full bg-success" aria-hidden="true" />Abierta</Badge>
      <Badge v-else-if="heroState === 'today'" tone="blue">Hoy en casa</Badge>
      <Badge v-else-if="heroState === 'pending'" tone="amber">Sin apuntar</Badge>
      <Badge v-else-if="heroState === 'off'" tone="slate">{{ selected.match.status === 'Cancelled' ? 'Cancelado' : 'Aplazado' }}</Badge>
      <Badge v-else-if="selected.recorded" tone="slate"><Icon icon="check" class="mr-1 h-2.5 w-2.5" />Apuntada</Badge>
      <Badge v-else-if="selected.prepared" tone="slate">Preparada</Badge>
    </div>

    <!-- En estrecho, lo recaudado va debajo a todo el ancho: en un tercio, «1.520,00 €» partiría línea. -->
    <div v-if="selected.recorded || selected.isOpen" class="@container mt-4">
      <dl class="grid grid-cols-2 gap-2 rounded-lg bg-surface-2 p-3 text-center @[24rem]:grid-cols-3">
        <div class="min-w-0"><dt class="text-2xs uppercase tracking-wide text-slate-500">Personas</dt><dd class="font-figures text-xl font-extrabold tabular-nums text-slate-900">{{ number(selected.spectators ?? 0) }}</dd></div>
        <div class="min-w-0"><dt class="text-2xs uppercase tracking-wide text-slate-500">Entradas</dt><dd class="font-figures text-xl font-extrabold tabular-nums text-slate-900">{{ number(selected.ticketsSold) }}</dd></div>
        <div class="col-span-2 min-w-0 @[24rem]:col-span-1"><dt class="text-2xs uppercase tracking-wide text-slate-500">Recaudado</dt><dd class="break-words font-figures text-xl font-extrabold tabular-nums text-slate-900">{{ money(selected.revenueCents) }}</dd></div>
      </dl>
    </div>

    <p class="mt-3 text-sm text-slate-600">
      <template v-if="heroState === 'open'">La taquilla está abierta<template v-if="selected.openedAt"> desde las {{ formatTime(selected.openedAt) }}</template>: las cifras se ponen al día solas.</template>
      <template v-else-if="heroState === 'today'">Hoy se juega en casa. Inicia la recaudación cuando empiece a entrar gente: cada persona que entra es un toque en el móvil.</template>
      <template v-else-if="heroState === 'closedToday'">
        {{ selected.closedAt ? `Taquilla cerrada a las ${formatTime(selected.closedAt)}.` : 'Taquilla apuntada a mano.' }}
        Si se cerró antes de tiempo, se puede volver a abrir hoy.
      </template>
      <template v-else-if="heroState === 'upcoming'">
        La taquilla en directo se abre el día del partido. Mientras, prepara los tipos de entrada y, si cobra otra persona,
        mándale el enlace de la puerta.
        <template v-if="selected.tickets.length"> Preparadas: {{ selected.tickets.map((t) => `${t.name} ${money(t.priceCents)}`).join(', ') }}.</template>
      </template>
      <template v-else-if="heroState === 'pending'">Sin apuntar. Si contasteis las entradas en papel, apúntala a mano.</template>
      <template v-else-if="heroState === 'off'">Partido {{ selected.match.status === 'Cancelled' ? 'cancelado' : 'aplazado' }}: no se abre la taquilla.</template>
      <template v-else-if="selected.notes">«{{ selected.notes }}»</template>
    </p>

    <div class="mt-4 flex flex-wrap gap-2">
      <RouterLink v-if="heroState === 'open'" :to="liveLink(selected)" class="btn-primary"><Icon icon="ticket" class="h-3.5 w-3.5" />Ir a la taquilla en directo</RouterLink>
      <button v-if="heroState === 'today'" type="button" class="btn-primary" @click="emit('open-tickets', 'start')"><Icon icon="play" class="h-3.5 w-3.5" />Iniciar la recaudación</button>
      <button v-if="heroState === 'closedToday' && selected.canOpen" type="button" class="btn-secondary" v-busy="reopening" :disabled="reopening" @click="emit('reopen')"><Icon icon="play" class="h-3.5 w-3.5" />Volver a abrir</button>
      <button v-if="heroState === 'upcoming'" type="button" class="btn-secondary" @click="emit('open-tickets', 'prepare')"><Icon icon="ticket" class="h-3.5 w-3.5" />{{ selected.tickets.length ? 'Cambiar las entradas' : 'Preparar las entradas' }}</button>
      <button v-if="doorLinkAvailable(selected)" type="button" class="btn-secondary" v-busy="doorBusy && !door" :disabled="doorBusy" @click="emit('open-door')">
        <Icon icon="link" class="h-3.5 w-3.5" />{{ selected.hasDoorLink ? 'Enlace de la puerta' : 'Enlace para la puerta' }}
      </button>
      <button v-if="selected.canRecord" type="button" :class="heroState === 'pending' ? 'btn-primary' : 'btn-ghost'" @click="emit('correct')">
        <Icon icon="pen" class="h-3.5 w-3.5" />{{ selected.recorded ? 'Corregir a mano' : 'Apuntar a mano' }}
      </button>
      <button v-if="selected.own" type="button" class="btn-ghost" :title="selected.isOpen ? 'Con la taquilla abierta no se puede cambiar el partido' : undefined" @click="emit('edit-own')">
        <Icon icon="calendar-day" class="h-3.5 w-3.5" />Editar el partido
      </button>
    </div>
  </section>
</template>

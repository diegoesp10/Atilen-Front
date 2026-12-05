<script setup lang="ts">
import { computed } from 'vue';
import MailLink from '@/components/legal/MailLink.vue';
import Badge from '@/components/ui/Badge.vue';
import type { FederationDto } from '@/types/federations';

/**
 * Las dos federaciones de un equipo, la nacional y la de su comunidad, con su correo y a la atención de quién. Con target
 * (la del acuerdo de un partido), la marca «Para este partido»; si es otra (una liga de otra comunidad), sale también.
 */
const props = defineProps<{ national: FederationDto; regional: FederationDto; target?: FederationDto | null }>();

const same = (a: FederationDto, b: FederationDto | null | undefined) => !!b && a.community === b.community;

const rows = computed(() => {
  const list = [
    { federation: props.national, caption: 'Nacional' },
    { federation: props.regional, caption: 'De tu comunidad' },
  ];
  if (props.target && !list.some((r) => same(r.federation, props.target))) list.push({ federation: props.target, caption: 'De la liga del partido' });
  return list.map((r) => ({ ...r, forMatch: same(r.federation, props.target) }));
});
</script>

<template>
  <ul class="divide-y divide-line">
    <li v-for="row in rows" :key="row.federation.community ?? 'national'" class="flex min-w-0 gap-3 py-3 first:pt-0 last:pb-0">
      <span class="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-slate-500">
        <Icon icon="building-columns" class="h-3.5 w-3.5" />
      </span>
      <div class="min-w-0 flex-1">
        <p class="text-2xs font-semibold uppercase tracking-wide text-slate-500">{{ row.caption }}</p>
        <p class="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-slate-900">
          <span class="min-w-0 break-words">{{ row.federation.name }}</span>
          <Badge v-if="row.forMatch" tone="blue">Para este partido</Badge>
        </p>
        <p v-if="row.federation.email" class="mt-0.5 text-sm text-slate-600">
          <MailLink :email="row.federation.email" class="text-brand-500 hover:underline" />
          <span v-if="row.federation.attention" class="text-slate-500"> · A la atención de {{ row.federation.attention }}</span>
        </p>
        <p v-else class="mt-0.5 text-sm text-slate-500">Sin correo en la app</p>
      </div>
    </li>
  </ul>
</template>

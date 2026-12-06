<script setup lang="ts">
import { computed } from 'vue';
import type { ClubSocialLinksDto } from '@/types/api';
import { socialLinkList } from '@/utils/socialLinks';

/**
 * La web y las redes sociales del club, cada una con su icono y su usuario; se abren en otra pestaña. Si el club no ha
 * puesto ninguna, no sale nada.
 */
const props = defineProps<{ links: ClubSocialLinksDto | null | undefined }>();

const list = computed(() => socialLinkList(props.links));
</script>

<template>
  <ul v-if="list.length" class="flex min-w-0 flex-wrap gap-2" aria-label="Redes sociales del club">
    <li v-for="link in list" :key="link.key" class="min-w-0 max-w-full">
      <a
        :href="link.url"
        target="_blank"
        rel="noopener noreferrer"
        :title="link.url"
        :aria-label="`${link.label}: ${link.text} (se abre en otra pestaña)`"
        class="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-brand-400 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
      >
        <Icon :icon="link.icon" class="h-4 w-4 shrink-0" />
        <span class="min-w-0 break-words">{{ link.text }}</span>
      </a>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import CrestImage from '@/components/teams/CrestImage.vue';
import PlayerAvatar from '@/components/teams/PlayerAvatar.vue';
import { useAuthStore } from '@/stores/auth';

// La cara de la cuenta: el club, que es uno por cuenta, el escudo de su club, entero (sin círculo); el jugador o el
// técnico con foto, su foto; si no, el icono de perfil (o nada, sin `fallback`). `active` lo rodea con el color de la
// marca (la página de su perfil o de su configuración está abierta).
const props = withDefaults(defineProps<{ size?: 20 | 24; active?: boolean; fallback?: boolean }>(), {
  size: 24,
  active: false,
  fallback: true,
});

const auth = useAuthStore();
const crest = computed(() => (auth.isClub ? auth.clubCrestUrl : null));
const photo = computed(() => auth.player?.photoUrl ?? auth.coach?.photoUrl ?? null);
const ring = computed(() => (props.active ? 'outline outline-2 outline-offset-2 outline-brand-500' : ''));
</script>

<template>
  <CrestImage v-if="crest" :src="crest" :size="size" :class="active ? `rounded-sm ${ring}` : ''">
    <Icon v-if="fallback" icon="circle-user" class="h-5 w-5" />
  </CrestImage>
  <PlayerAvatar v-else-if="photo" :src="photo" :name="auth.displayName" size="xs" decorative :class="ring" />
  <Icon v-else-if="fallback" icon="circle-user" class="h-5 w-5" />
</template>

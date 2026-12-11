<script setup lang="ts">
import { computed } from 'vue';
import CrestImage from '@/components/teams/CrestImage.vue';
import PlayerAvatar from '@/components/teams/PlayerAvatar.vue';
import { useAuthStore } from '@/stores/auth';

// La cara de la cuenta en el botón de su menú (solo ahí: dentro del menú no se repite): el club, que es uno por cuenta, el
// escudo de su club, entero (sin círculo); el jugador o el técnico con foto, su foto; si no, el icono de perfil.
// `active` lo rodea con el color de la marca (la página de su perfil o de su configuración está abierta). Es el botón del
// menú: pulsar la foto abre el menú, no la amplía (se ve en grande en «Mi perfil» o en la configuración).
const props = withDefaults(defineProps<{ active?: boolean }>(), { active: false });

const auth = useAuthStore();
const crest = computed(() => (auth.isClub ? auth.clubCrestUrl : null));
const photo = computed(() => auth.player?.photoUrl ?? auth.coach?.photoUrl ?? null);
const ring = computed(() => (props.active ? 'outline outline-2 outline-offset-2 outline-brand-500' : ''));
</script>

<template>
  <CrestImage v-if="crest" :src="crest" :size="24" :class="active ? `rounded-sm ${ring}` : ''">
    <Icon icon="circle-user" class="h-5 w-5" />
  </CrestImage>
  <PlayerAvatar v-else-if="photo" :src="photo" :name="auth.displayName" size="xs" decorative :zoomable="false" :class="ring" />
  <Icon v-else icon="circle-user" class="h-5 w-5" />
</template>

<script setup lang="ts">
import { useResendVerification } from '@/composables/useResendVerification';

// La acción del aviso «Verifica tu cuenta» de la campanita: pide otro correo; lo que pasa lo dice un aviso flotante.
const { sending, sentTo, resend } = useResendVerification();
</script>

<template>
  <button type="button" class="btn-secondary btn-sm" v-busy="sending" :disabled="sending" @click="resend">
    <Icon icon="paper-plane" class="h-3 w-3" />{{ sentTo ? 'Mandarlo otra vez' : 'Mandarme otro correo' }}
  </button>
</template>

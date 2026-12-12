<script setup lang="ts">
import EmailText from '@/components/ui/EmailText.vue';

defineProps<{ email: string }>();
</script>

<template>
  <a :href="`mailto:${email}`"><EmailText :email="email" /></a>
</template>

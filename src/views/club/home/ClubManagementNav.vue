<script setup lang="ts">
import PanelCard from '@/components/ui/PanelCard.vue';
</script>

<template>
  <PanelCard title="Gestión del club" heading-id="club-management" collapse-key="club.management" class="mb-6">
    <p class="mt-1 text-xs text-slate-500">La agenda, los partidos, los entrenamientos y las convocatorias los prepara tu cuerpo técnico: tú los consultas, todos juntos en «Agenda del club» o en la plantilla de cada equipo.</p>
    <div class="@container mt-3">
      <nav class="grid grid-cols-1 gap-2 @md:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-5" aria-label="Gestión del club">
        <RouterLink :to="{ name: 'club-agenda' }" class="btn-secondary justify-center py-2.5">
          <Icon icon="calendar-days" class="mr-1.5 h-3.5 w-3.5" />Agenda del club
        </RouterLink>
        <RouterLink :to="{ name: 'club-attendance' }" class="btn-primary justify-center py-2.5">
          <Icon icon="ticket" class="mr-1.5 h-3.5 w-3.5" />Taquilla
        </RouterLink>
        <RouterLink :to="{ name: 'club-passes' }" class="btn-secondary justify-center py-2.5">
          <Icon icon="key" class="mr-1.5 h-3.5 w-3.5" />Pases
        </RouterLink>
        <RouterLink :to="{ name: 'licenses' }" class="btn-secondary justify-center py-2.5">
          <Icon icon="credit-card" class="mr-1.5 h-3.5 w-3.5" />Licencias
        </RouterLink>
        <a href="#nombrar-tecnico" class="btn-secondary justify-center py-2.5">
          <Icon icon="user-check" class="mr-1.5 h-3.5 w-3.5" />Nombrar técnicos
        </a>
      </nav>
    </div>
  </PanelCard>
</template>

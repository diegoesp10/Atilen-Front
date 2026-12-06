<script setup lang="ts">
import DataSourceSection from '@/components/legal/DataSourceSection.vue';
import LegalPage from '@/components/legal/LegalPage.vue';
import MailLink from '@/components/legal/MailLink.vue';
import { dataSources, legalEntity } from '@/legal/entity';

/**
 * De qué webs salen los datos públicos que usa Atilen y para qué. Una sección por fuente, sacada de la misma lista que
 * citan las condiciones y la privacidad: una federación nueva es una entrada más en `dataSources`, no otra página.
 */
</script>

<template>
  <LegalPage title="Fuentes de datos" subtitle="De qué webs salen los datos públicos que usa Atilen y para qué.">
    <section>
      <p>
        Las ligas, el calendario y los resultados, las clasificaciones, las actas oficiales, los árbitros y las sanciones
        que ves en Atilen salen de webs públicas del fútbol de cada territorio, y la dirección de los campos, de un mapa
        abierto. Aquí tienes cada una: qué se toma de ella y para qué.
      </p>
      <p>
        Lo demás (las actas internas, los entrenamientos, las convocatorias, los vídeos…) lo ponen los clubes, sus cuerpos
        técnicos y los jugadores.
      </p>
    </section>

    <DataSourceSection v-for="source in dataSources" :key="source.id" :source="source" />

    <section>
      <h2>Si un dato no cuadra</h2>
      <p>
        Atilen no es un servicio oficial de ninguna federación ni está vinculado a ellas, y no garantiza que estos datos
        sean exactos, completos o estén al día. Si no coinciden, prevalece el acta oficial publicada por la federación,
        que se enlaza desde cada partido. Si ves algo mal, escríbenos a <MailLink :email="legalEntity.supportEmail" />.
      </p>
      <p>
        Los nombres y escudos de clubes y competiciones se usan solo para identificarlos y pertenecen a sus titulares. Más
        detalle en las <RouterLink to="/condiciones">condiciones de uso</RouterLink> y la
        <RouterLink to="/privacidad">política de privacidad</RouterLink>.
      </p>
    </section>
  </LegalPage>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import type { ChoiceOption } from '@/components/ui/choice';
import FitBox from '@/components/ui/FitBox.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import type { SelectOption } from '@/components/ui/SearchSelect.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import SortPicker from '@/components/ui/SortPicker.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import StatCard from '@/components/ui/StatCard.vue';
import StorageMeter from '@/components/licensing/StorageMeter.vue';
import StoragePacksBlocked from '@/components/licensing/StoragePacksBlocked.vue';
import StoragePacksEditor from '@/components/licensing/StoragePacksEditor.vue';
import TeamStorageItem from '@/components/licensing/TeamStorageItem.vue';
import { isSubscribed, priceOf, storageLevel } from '@/components/licensing/plans';
import { useSort } from '@/composables/useSort';
import { useAuthStore } from '@/stores/auth';
import type {
  ClubLicenseDto,
  ClubStorageCheckDto,
  ClubStorageReportDto,
  ClubStorageTeamDto,
  ClubStorageVideoDto,
  LicensingCatalogDto,
  VideoStatus,
} from '@/types/api';
import { billingIntervalSuffix, formatDate, formatKickoff, formatPrice, formatStorage, videoPartLabels, videoStatusLabels, type Tone } from '@/utils/format';

/**
 * Espacio de vídeo de los equipos del club (solo la cuenta del club): cada equipo tiene el suyo (lo que incluye cada
 * equipo más sus ampliaciones), con lo que ocupan sus vídeos, sus jugadas y sus subidas en curso; lo que ocupa cada
 * partido y la comprobación con el almacén. Desde aquí se amplía el de cada equipo; los vídeos los borra el cuerpo técnico
 * desde el partido (el club consulta las plantillas, no escribe en ellas). Los avisos de la campanita llegan con
 * ?equipo={teamId}, que resalta ese equipo y filtra sus vídeos.
 */
const auth = useAuthStore();
const route = useRoute();

const report = shallowRef<ClubStorageReportDto | null>(null);
const license = ref<ClubLicenseDto | null>(null);
const catalog = shallowRef<LicensingCatalogDto | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);
const notice = ref<string | null>(null);

async function load() {
  loading.value = true;
  error.value = null;
  try {
    const [storage, status] = await Promise.all([api.videos.clubStorage(), api.licensing.status()]);
    report.value = storage;
    catalog.value = status.catalog;
    license.value = status.licenses[0] ?? null;
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
}
watch(() => auth.isClub, (isClub) => { if (isClub) void load(); else loading.value = false; }, { immediate: true });

const summary = computed(() => report.value?.summary ?? null);
const videos = computed(() => report.value?.videos ?? []);
const uploads = computed(() => report.value?.uploads ?? []);
const uploadingBytes = computed(() => uploads.value.reduce((sum, u) => sum + u.sizeBytes, 0));
const savedBytes = computed(() => videos.value.reduce((sum, v) => sum + (v.originalSizeBytes ? Math.max(0, v.originalSizeBytes - v.sizeBytes) : 0), 0));
const teamsWithVideos = computed(() => (report.value?.teams ?? []).filter((t) => t.videos > 0).length);
// Al pasar del 80 % y del 95 % de su espacio la API avisa al club en la campanita, equipo por equipo; aquí se ve lo mismo.
const fullTeams = computed(() => (summary.value?.teams ?? []).filter((t) => t.full));
const lowTeams = computed(() => (summary.value?.teams ?? []).filter((t) => !t.full && storageLevel(t) > 0));
const teamNames = (teams: readonly { teamName: string }[]) => teams.map((t) => t.teamName).join(', ');
// La barra de todos juntos: la API marca `full` si algún equipo está lleno (para avisar); aquí solo cuenta lo libre entre todos.
const totalMeter = computed(() => (summary.value ? { ...summary.value, full: summary.value.freeBytes <= 0 } : null));

function onStorageChanged(updated: ClubLicenseDto, message: string) {
  license.value = updated;
  notice.value = message;
  if (report.value) report.value = { ...report.value, summary: updated.storage };
}

// --- El espacio de cada equipo: con la licencia contratada y renovándose, el club lo amplía o lo reduce

const editable = computed(() => !!license.value && isSubscribed(license.value));
const packPrice = computed(() => {
  if (!catalog.value) return '';
  const interval = license.value?.nextInterval ?? license.value?.interval ?? 'Monthly';
  return `${formatPrice(priceOf(catalog.value.storagePack, interval), catalog.value.currency)}${billingIntervalSuffix[interval]}`;
});
// Cada equipo con su espacio y lo que ocupa por partes: sus vídeos, sus subidas en curso y las jugadas recortadas de ellos.
const teamCards = computed(() => {
  const details = new Map((report.value?.teams ?? []).map((t) => [t.teamId, t]));
  return (summary.value?.teams ?? []).map((team) => ({ team, detail: details.get(team.teamId) ?? null }));
});
const teamBytes = (t: ClubStorageTeamDto) => t.sizeBytes + t.uploadingBytes + t.highlightBytes;

// --- Comprobación con el almacén: lo que ocupa de verdad cada equipo

const checking = ref(false);
const check = shallowRef<ClubStorageCheckDto | null>(null);
const checkError = ref<string | null>(null);

async function runCheck() {
  checking.value = true;
  checkError.value = null;
  try {
    check.value = await api.videos.checkClubStorage();
  } catch (e) {
    checkError.value = errorMessage(e);
  } finally {
    checking.value = false;
  }
}
const checkOk = computed(() => !!check.value && check.value.matching === check.value.videos);

// --- Vídeos

const teamFilter = ref<string>('all');
const teamOptions = computed<ChoiceOption[]>(() => [
  { value: 'all', label: 'Todos', count: videos.value.length },
  ...(report.value?.teams ?? []).filter((t) => t.videos > 0).map((t) => ({ value: t.teamId, label: t.teamName, count: t.videos })),
]);
watch(teamOptions, (options) => { if (!options.some((o) => o.value === teamFilter.value)) teamFilter.value = 'all'; });

// El equipo del aviso de la campanita: resaltado, a la vista y con sus vídeos filtrados.
const focusedTeam = computed(() => (typeof route.query.equipo === 'string' ? route.query.equipo : null));
watch([focusedTeam, summary], async ([teamId, loaded]) => {
  if (!teamId || !loaded?.teams.some((t) => t.teamId === teamId)) return;
  if (videos.value.some((v) => v.teamId === teamId)) teamFilter.value = teamId;
  await nextTick();
  document.getElementById(`equipo-${teamId}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
});
const videoRows = computed(() => videos.value.filter((v) => teamFilter.value === 'all' || v.teamId === teamFilter.value));
const filteredBytes = computed(() => videoRows.value.reduce((sum, v) => sum + v.sizeBytes, 0));

type VideoKey = 'match' | 'team' | 'size' | 'uploaded';
const videoTable = useSort<ClubStorageVideoDto, VideoKey>(
  videoRows,
  {
    match: (v) => (v.kickoffAt ? Date.parse(v.kickoffAt) : null),
    team: (v) => v.teamName,
    size: (v) => v.sizeBytes,
    uploaded: (v) => Date.parse(v.uploadedAt),
  },
  'size',
  { ascendingFirst: ['team'] },
);
const videoSortOptions: SelectOption[] = [
  { value: 'size', label: 'Lo que ocupa' },
  { value: 'match', label: 'Fecha del partido' },
  { value: 'uploaded', label: 'Fecha de subida' },
  { value: 'team', label: 'Equipo' },
];

const statusTone: Record<VideoStatus, Tone> = { Ready: 'green', Processing: 'blue', Uploaded: 'slate', Failed: 'amber' };
const sheetLink = (v: ClubStorageVideoDto) => ({ name: 'sheet', params: { squadId: v.squadId, matchId: v.matchId }, query: { tab: 'video' } });

const videoSteps = [[], ['tight'], ['stacked']] as const;
const vt = {
  box: 'group/videos overflow-x-hidden data-[stacked]:overflow-x-auto',
  picker: 'hidden border-b border-slate-100 pb-2 group-data-[stacked]/videos:flex',
  table: 'min-w-full text-sm group-data-[stacked]/videos:block group-data-[tight]/videos:text-xs',
  head: 'text-xs text-slate-500 group-data-[stacked]/videos:hidden',
  th: 'px-2 py-2 text-left first:pl-0 last:pr-0 group-data-[tight]/videos:px-1',
  body: 'divide-y divide-slate-100 group-data-[stacked]/videos:block',
  row: 'align-top group-data-[stacked]/videos:block group-data-[stacked]/videos:py-3',
  td: 'px-2 py-2 first:pl-0 last:pr-0 group-data-[tight]/videos:px-1 group-data-[stacked]/videos:block group-data-[stacked]/videos:px-0 group-data-[stacked]/videos:py-0.5',
  title: 'min-w-[12rem] group-data-[tight]/videos:min-w-[9rem] group-data-[stacked]/videos:min-w-0',
  num: 'text-right group-data-[stacked]/videos:text-left',
  label: 'hidden text-xs text-slate-500 group-data-[stacked]/videos:inline',
} as const;

const percentOf = (part: number, total: number) => (total > 0 ? Math.min(100, Math.round((part / total) * 100)) : 0);
</script>

<template>
  <div class="mx-auto max-w-medium">
    <PageHeader
      title="Espacio de vídeo"
      subtitle="Cada equipo tiene su espacio de vídeo: lo que ocupan sus vídeos, partido a partido, y sus ampliaciones. Solo lo ve la cuenta del club."
    >
      <template v-if="auth.isClub && report" #actions>
        <button
          type="button"
          class="btn-secondary"
          v-busy="checking"
          :disabled="checking"
          title="Mira en el almacén lo que ocupan de verdad los archivos de vuestros vídeos"
          @click="runCheck"
        >
          <Icon icon="cloud" class="mr-1.5 h-3.5 w-3.5" />Comprobar en el almacén
        </button>
      </template>
    </PageHeader>

    <Alert v-if="!auth.isClub" kind="warning">Solo la cuenta del club ve el espacio de vídeo de todos sus equipos.</Alert>

    <template v-else>
      <Alert v-if="error" kind="error" class="mb-4">{{ error }}</Alert>
      <Alert v-if="notice" kind="success" class="mb-4">{{ notice }}</Alert>
      <LoadingState v-if="loading && !report" label="Cargando el espacio de vídeo" shape="page" />

      <div v-if="report && summary" class="space-y-6">
        <!-- Resumen -->
        <section class="card">
          <h2 class="mb-2 font-semibold text-slate-900">Entre todos los equipos</h2>
          <StorageMeter v-if="totalMeter" :storage="totalMeter" />
          <p class="mt-2 text-xs text-slate-500">
            {{ summary.includedGb }} GB por equipo, más las ampliaciones que le contrates a cada uno. Cuenta lo que ocupa cada vídeo (menos
            cuando el servidor lo comprime), las jugadas destacadas recortadas de ellos que cubre el club y lo que reservan las subidas en curso.
          </p>
          <p v-if="report.highlights > 0" class="mt-1 text-xs text-slate-500">
            <Icon icon="film" class="mr-1 h-3 w-3 text-slate-400" />{{ report.highlights === 1 ? '1 jugada destacada ocupa' : `${report.highlights} jugadas destacadas ocupan` }}
            {{ formatStorage(report.highlightBytes) }}: las del cuerpo técnico y las que cubre a cada jugador, y siguen aunque se borre el vídeo.
            <RouterLink :to="{ name: 'club-highlights' }" class="font-medium text-accent-400 hover:underline">Ver las de tus jugadores</RouterLink>
          </p>
          <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard label="Ocupado" :value="formatStorage(summary.usedBytes)" :hint="uploadingBytes > 0 ? `${formatStorage(uploadingBytes)} de subidas en curso` : `de ${formatStorage(summary.limitBytes)}`" accent />
            <StatCard label="Libre" :value="formatStorage(summary.freeBytes)" :hint="`${Math.max(0, 100 - percentOf(summary.usedBytes, summary.limitBytes))} % del espacio`" />
            <StatCard
              label="Vídeos"
              :value="videos.length"
              :hint="savedBytes > 0 ? `La compresión os ha ahorrado ${formatStorage(savedBytes)}` : teamsWithVideos > 0 ? `De ${teamsWithVideos === 1 ? '1 equipo' : `${teamsWithVideos} equipos`}` : 'Todavía ninguno'"
            />
          </div>
          <Alert v-if="fullTeams.length" kind="warning" class="mt-4">
            <strong>{{ fullTeams.length === 1 ? `${fullTeams[0].teamName} no tiene sitio.` : `${teamNames(fullTeams)} no tienen sitio.` }}</strong>
            Hasta liberar espacio o ampliarlo no pueden subir vídeos. Su cuerpo técnico puede borrar desde el partido los que ya no necesitéis.
          </Alert>
          <Alert v-if="lowTeams.length" kind="warning" class="mt-4">
            <strong>Queda poco espacio en {{ teamNames(lowTeams) }}.</strong>
            Amplíalo aquí abajo o pide a su cuerpo técnico que borre desde el partido los vídeos que ya no necesitéis, para que se puedan seguir
            subiendo partidos.
          </Alert>
        </section>

        <!-- Comprobación con el almacén -->
        <Alert v-if="checkError" kind="error">{{ checkError }}</Alert>
        <section v-if="check" class="card">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <h2 class="font-semibold text-slate-900">Comprobación en el almacén</h2>
            <span class="text-xs text-slate-500">{{ formatKickoff(check.checkedAt) }}</span>
          </div>
          <Alert v-if="check.videos === 0" kind="info" class="mt-3">Todavía no hay ningún vídeo que comprobar.</Alert>
          <Alert v-else-if="checkOk" kind="success" class="mt-3">
            Todo cuadra: {{ check.videos === 1 ? 'el vídeo está' : `los ${check.videos} vídeos están` }} en el almacén y
            {{ check.videos === 1 ? 'ocupa' : 'ocupan' }} {{ formatStorage(check.storedBytes) }}, lo mismo que cuenta vuestro espacio.
          </Alert>
          <Alert v-else kind="warning" class="mt-3">
            {{ check.videos - check.matching }} de {{ check.videos }} vídeos no cuadran con el almacén. En vuestro espacio cuenta lo que dice cada vídeo;
            si no se arregla solo en un rato (una compresión que está acabando), avisa al soporte.
          </Alert>
          <ul v-if="check.teams.length > 1" class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <li v-for="team in check.teams" :key="team.teamId" class="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-xs">
              <span class="min-w-0 break-words font-medium text-slate-800">{{ team.teamName }}</span>
              <span class="shrink-0 tabular-nums" :class="team.expectedBytes === team.storedBytes ? 'text-slate-600' : 'font-semibold text-warning'">
                <Icon :icon="team.expectedBytes === team.storedBytes ? 'circle-check' : 'triangle-exclamation'" class="mr-1 h-3 w-3" />{{ formatStorage(team.storedBytes) }}
                <template v-if="team.expectedBytes !== team.storedBytes"> de {{ formatStorage(team.expectedBytes) }}</template>
              </span>
            </li>
          </ul>
          <div v-if="check.missing.length" class="mt-3">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">No están en el almacén</p>
            <ul class="mt-1 space-y-1 text-sm">
              <li v-for="issue in check.missing" :key="issue.videoId" class="break-words text-slate-700">
                {{ issue.title }} <span class="text-xs text-slate-500">· {{ issue.teamName }} · {{ formatStorage(issue.expectedBytes) }}</span>
              </li>
            </ul>
          </div>
          <div v-if="check.sizeMismatch.length" class="mt-3">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Ocupan otra cosa en el almacén</p>
            <ul class="mt-1 space-y-1 text-sm">
              <li v-for="issue in check.sizeMismatch" :key="issue.videoId" class="break-words text-slate-700">
                {{ issue.title }}
                <span class="text-xs text-slate-500">· {{ issue.teamName }} · {{ formatStorage(issue.expectedBytes) }} en vuestro espacio, {{ formatStorage(issue.storedBytes ?? 0) }} en el almacén</span>
              </li>
            </ul>
          </div>
          <p v-if="check.extraFiles > 0" class="mt-3 text-xs text-slate-500">
            Hay {{ check.extraFiles === 1 ? '1 archivo suelto' : `${check.extraFiles} archivos sueltos` }} ({{ formatStorage(check.extraBytes) }}) que no son de ningún vídeo:
            no cuentan en vuestro espacio.
          </p>
        </section>

        <!-- El espacio de cada equipo: lo que ocupa y sus ampliaciones -->
        <section class="card">
          <h2 class="font-semibold text-slate-900">Espacio de cada equipo</h2>
          <p class="mt-1 text-xs text-slate-500">
            Cada equipo gasta solo el suyo y su cuerpo técnico solo ve el de su equipo. Las ampliaciones van con la licencia del club: suman
            {{ summary.packGb }} GB cada una<template v-if="packPrice"> por {{ packPrice }}</template>, se pagan con ella y se renuevan con ella.
          </p>
          <StoragePacksBlocked v-if="license && !editable" :license="license" class="mt-3" />
          <ul class="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
            <li v-for="{ team, detail } in teamCards" :key="team.teamId" class="min-w-0">
              <TeamStorageItem :team="team" :highlighted="team.teamId === focusedTeam">
                <p v-if="detail" class="mt-1.5 text-xs text-slate-500">
                  {{ detail.videos === 1 ? '1 vídeo' : `${detail.videos} vídeos` }} · {{ formatStorage(teamBytes(detail)) }}
                  <template v-if="detail.uploadingBytes > 0"> · {{ formatStorage(detail.uploadingBytes) }} subiéndose</template>
                  <template v-if="detail.highlightBytes > 0"> · {{ formatStorage(detail.highlightBytes) }} en jugadas</template>
                </p>
                <StoragePacksEditor v-if="editable && license && catalog" :license="license" :catalog="catalog" :team="team" @changed="onStorageChanged" />
              </TeamStorageItem>
            </li>
          </ul>
        </section>

        <!-- Subidas en curso -->
        <section v-if="uploads.length" class="card">
          <h2 class="font-semibold text-slate-900">Subidas en curso</h2>
          <p class="mt-1 text-xs text-slate-500">
            Lo que van a ocupar ya cuenta en el espacio, para que no se llene a mitad de subida. Una subida abandonada deja de contar cuando caduca.
          </p>
          <ul class="mt-3 space-y-3">
            <li v-for="upload in uploads" :key="upload.uploadId" class="rounded-lg border border-line px-3 py-2">
              <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
                <span class="min-w-0 break-words font-medium text-slate-900">{{ upload.teamName }} · {{ videoPartLabels[upload.part] }}</span>
                <span class="whitespace-nowrap tabular-nums text-slate-600">{{ formatStorage(upload.receivedBytes) }} de {{ formatStorage(upload.sizeBytes) }}</span>
              </div>
              <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
                <div class="h-full rounded-full bg-brand-500" :style="{ width: `${percentOf(upload.receivedBytes, upload.sizeBytes)}%` }" />
              </div>
              <p class="mt-1 text-xs text-slate-500">La sube {{ upload.uploadedBy }} · caduca el {{ formatKickoff(upload.expiresAt) }} si no recibe nada más</p>
            </li>
          </ul>
        </section>

        <!-- Vídeos -->
        <section class="card space-y-3">
          <div>
            <h2 class="font-semibold text-slate-900">Lo que ocupa cada partido</h2>
            <p class="mt-1 text-xs text-slate-500">
              Para liberar espacio, el cuerpo técnico de cada equipo puede borrar desde el partido los vídeos que ya no necesitéis.
            </p>
          </div>
          <p v-if="videos.length === 0" class="text-sm text-slate-500">Todavía no habéis subido ningún vídeo.</p>
          <template v-else>
            <ChoiceToggle v-if="teamOptions.length > 2" v-model="teamFilter" :options="teamOptions" label="Equipo del que enseñar los vídeos" size="xs" min-item="8rem" />
            <p v-if="teamFilter !== 'all'" class="text-xs text-slate-500">{{ videoRows.length }} de {{ videos.length }} · {{ formatStorage(filteredBytes) }}</p>
            <FitBox :steps="videoSteps" :class="vt.box">
              <SortPicker
                :class="vt.picker"
                :options="videoSortOptions"
                :sort-key="videoTable.sortKey.value"
                :sort-desc="videoTable.sortDesc.value"
                :kinds="{ match: 'date', uploaded: 'date', team: 'text' }"
                label="Columna por la que se ordenan los vídeos"
                @sort="videoTable.sortBy"
              />
              <table :class="vt.table">
                <thead :class="vt.head">
                  <tr>
                    <SortHeader :class="vt.th" label="Partido" title="Fecha del partido" v-bind="videoTable.state('match')" @sort="videoTable.sortBy('match')" />
                    <SortHeader :class="vt.th" label="Equipo" v-bind="videoTable.state('team')" @sort="videoTable.sortBy('team')" />
                    <SortHeader :class="[vt.th, 'text-right']" label="Ocupa" v-bind="videoTable.state('size')" @sort="videoTable.sortBy('size')" />
                    <SortHeader :class="vt.th" label="Subido" title="Fecha de subida" v-bind="videoTable.state('uploaded')" @sort="videoTable.sortBy('uploaded')" />
                    <th :class="vt.th"><span class="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody :class="vt.body">
                  <tr v-for="v in videoTable.sorted.value" :key="v.videoId" :class="vt.row">
                    <td :class="[vt.td, vt.title]">
                      <p class="break-words font-medium text-slate-900">{{ v.title }}</p>
                      <p class="text-xs text-slate-500">
                        {{ videoPartLabels[v.part] }}<template v-if="v.kickoffAt"> · {{ formatDate(v.kickoffAt) }}</template>
                      </p>
                    </td>
                    <td :class="vt.td" class="text-slate-700"><span :class="vt.label">Equipo: </span>{{ v.teamName }}</td>
                    <td :class="[vt.td, vt.num]">
                      <span :class="vt.label">Ocupa: </span>
                      <span class="whitespace-nowrap font-semibold tabular-nums text-slate-900">{{ formatStorage(v.sizeBytes) }}</span>
                      <p v-if="v.originalSizeBytes" class="whitespace-nowrap text-xs text-slate-500 group-data-[stacked]/videos:ml-1.5 group-data-[stacked]/videos:inline">
                        antes {{ formatStorage(v.originalSizeBytes) }}
                      </p>
                      <Badge v-if="v.status !== 'Ready'" :tone="statusTone[v.status]" class="mt-1 group-data-[stacked]/videos:ml-1.5">{{ videoStatusLabels[v.status] }}</Badge>
                    </td>
                    <td :class="vt.td" class="text-xs text-slate-500">
                      <span :class="vt.label">Subido: </span>{{ formatDate(v.uploadedAt) }} · {{ v.uploadedBy }}
                    </td>
                    <td :class="vt.td" class="whitespace-nowrap text-right group-data-[stacked]/videos:pt-2 group-data-[stacked]/videos:text-left">
                      <RouterLink :to="sheetLink(v)" class="btn-secondary btn-sm" :title="`Abrir el vídeo de ${v.title}`">
                        <Icon icon="play" class="mr-1.5 h-3 w-3" />Ver
                      </RouterLink>
                    </td>
                  </tr>
                </tbody>
              </table>
            </FitBox>
          </template>
        </section>
      </div>
    </template>
  </div>
</template>

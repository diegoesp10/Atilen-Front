import { computed, ref, watch, type ComponentPublicInstance, type Ref, type ShallowRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ALL_TEAMS_QUERY, initialTeam, teamBoxOffice, teamOptions } from '@/components/attendance/boxOfficeTeams';
import type { ClubAttendanceDto } from '@/types/attendance';
import { defaultMatch } from './clubAttendance';

/**
 * El equipo y el partido con los que se trabaja en la taquilla del club, los dos guardados en la dirección para volver a
 * ellos. `hero` es la tarjeta del partido elegido, para llevar la vista a ella al elegirlo en la tabla.
 */
export function useAttendanceSelection(attendance: Ref<ClubAttendanceDto | null>, hero: Readonly<ShallowRef<ComponentPublicInstance | null>>) {
  const route = useRoute();
  const router = useRouter();

  // --- El equipo: la taquilla va por equipos, los que cubre la licencia del club (con varios, también todo el club a la
  // vez, ''). Se elige al cargar (el de la dirección, el del partido que llega en ella, el que juega hoy...) y queda en la
  // dirección al cambiarlo, para volver a él. ---
  const teamId = ref('');
  const teams = computed(() => attendance.value?.teams ?? []);
  const allMatches = computed(() => attendance.value?.matches ?? []);
  const selectedTeam = computed(() => teams.value.find((t) => t.teamId === teamId.value) ?? null);
  const homeMatches = computed(() => allMatches.value.filter((m) => !teamId.value || m.teamId === teamId.value));
  // Cada partido dice de qué equipo es solo cuando se ven todos a la vez.
  const showTeamNames = computed(() => teams.value.length > 1 && !teamId.value);
  const teamChoices = computed(() => teamOptions(teams.value, allMatches.value, attendance.value?.seasonLabel ?? null));
  const teamBox = computed(() => teamBoxOffice(homeMatches.value));

  let teamSettled = false;
  watch(
    attendance,
    (value) => {
      if (!value) return;
      // Un equipo que ya no cubre la licencia (se quitó en «Mi club») deja paso al primero.
      const gone = teamId.value !== '' && !value.teams.some((t) => t.teamId === teamId.value);
      if (teamSettled && !gone) return;
      teamSettled = true;
      teamId.value = initialTeam(value.teams, value.matches, gone ? {} : { team: route.query.equipo, match: route.query.partido });
    },
    { immediate: true },
  );

  // --- El partido elegido (en la tabla o en el calendario): arriba y en el resumen. Sin elegir, arriba va el de hoy (o el
  // que tenga la taquilla abierta), si no el próximo, si no el último; y el resumen es lo que va de temporada. ---
  const pickedId = ref<string | null>(null);
  const picked = computed(() => homeMatches.value.find((m) => m.matchId === pickedId.value) ?? null);
  const featured = computed(() => defaultMatch(homeMatches.value));
  const selected = computed(() => picked.value ?? featured.value);

  // Al volver de la taquilla en directo llega el partido en la dirección: se elige una vez, al cargar.
  let askedPicked = false;
  watch(
    homeMatches,
    (list) => {
      if (pickedId.value && !list.some((m) => m.matchId === pickedId.value)) pickedId.value = null;
      if (askedPicked || list.length === 0) return;
      askedPicked = true;
      const asked = typeof route.query.partido === 'string' ? list.find((m) => m.matchId === route.query.partido) : undefined;
      if (asked) pickedId.value = asked.matchId;
    },
    { immediate: true },
  );

  function pick(matchId: string, scroll = false) {
    pickedId.value = matchId;
    if (scroll) (hero.value?.$el as HTMLElement | undefined)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function unpick() {
    pickedId.value = null;
    if (route.query.partido) void router.replace({ query: { ...route.query, partido: undefined } });
  }

  function chooseTeam(id: string | null) {
    teamId.value = id ?? '';
    pickedId.value = null;
    void router.replace({ query: { ...route.query, equipo: id ?? ALL_TEAMS_QUERY, partido: undefined } });
  }

  return {
    teamId, teams, allMatches, selectedTeam, homeMatches, showTeamNames, teamChoices, teamBox,
    pickedId, picked, selected, pick, unpick, chooseTeam,
  };
}

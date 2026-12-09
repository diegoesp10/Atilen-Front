import { computed, type Ref } from 'vue';
import type { ReviewGroup } from '@/components/trainings/CallUpReviewModal.vue';
import type { CallUpEntryDto, GroundDto, MatchCallUpDto } from '@/types/api';
import { reviewPlayerOf, type CallUpGroup, type MeetDraft } from './callUp';

/**
 * Lo que enseña el repaso antes de enviar: los convocados por posición, los que no van y, si ya estaba enviada, quién
 * entra, quién sale y si cambia la cita.
 */
export function useCallUpReview(opts: {
  data: Ref<MatchCallUpDto | null>;
  photos: Readonly<Ref<Record<string, string | null>>>;
  byPosition: Readonly<Ref<CallUpGroup[]>>;
  sorted: Readonly<Ref<CallUpEntryDto[]>>;
  called: Ref<Set<string>>;
  savedCalled: Readonly<Ref<Set<string>>>;
  meetChanged: Readonly<Ref<boolean>>;
  meet: Ref<MeetDraft>;
  groundList: Readonly<Ref<GroundDto[]>>;
}) {
  const { data, photos, byPosition, sorted, called, savedCalled, meetChanged, meet, groundList } = opts;
  const reviewPlayer = (e: CallUpEntryDto) => reviewPlayerOf(e, photos.value[e.squadPlayerId] ?? null);

  const reviewGroups = computed<ReviewGroup[]>(() =>
    byPosition.value.map((g) => ({ key: g.key, label: g.label, short: g.short, total: g.entries.length, players: g.entries.filter((e) => called.value.has(e.squadPlayerId)).map(reviewPlayer) })),
  );
  const reviewNotCalled = computed(() => sorted.value.filter((e) => !called.value.has(e.squadPlayerId)).map(reviewPlayer));
  const reviewChanges = computed(() => {
    if (data.value?.status !== 'Published') return null;
    return {
      entering: [...called.value].filter((id) => !savedCalled.value.has(id)),
      leaving: [...savedCalled.value].filter((id) => !called.value.has(id)),
      meetChanged: meetChanged.value,
    };
  });
  const chosenGround = computed(() => groundList.value.find((g) => g.id === meet.value.groundId) ?? null);

  return { reviewGroups, reviewNotCalled, reviewChanges, chosenGround };
}

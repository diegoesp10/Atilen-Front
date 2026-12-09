import { computed, ref, type Ref } from 'vue';
import type { CallUpRequest, MatchCallUpDto } from '@/types/api';
import { blocked, savedMeet, sizeValid, type MeetDraft } from './callUp';

/**
 * El borrador local de lo que el cuerpo técnico está preparando: a quién lleva, la cita y a cuántos convoca (el número
 * fijo de la plantilla o el que se diga aquí, que se pregunta al empezar la convocatoria). Es exacto: no se puede marcar
 * a más y, si se envía con menos, el cuerpo técnico y el club reciben un aviso. Sabe si hay algo sin guardar y por qué
 * no se puede guardar todavía.
 */
export function useCallUpDraft(data: Ref<MatchCallUpDto | null>, editable: Readonly<Ref<boolean>>) {
  const called = ref(new Set<string>());
  const meet = ref<MeetDraft>({ date: '', time: '', groundId: null, place: '', notes: '' });

  const size = ref<number | null>(null);
  const sizeAskOpen = ref(false);
  const sizeDraft = ref<number | null>(null);
  function openSizeAsk() {
    sizeDraft.value = size.value ?? data.value?.suggestedSize ?? null;
    sizeAskOpen.value = true;
  }
  function confirmSize() {
    if (!sizeValid(sizeDraft.value)) return;
    size.value = sizeDraft.value;
    sizeAskOpen.value = false;
  }

  // ask: false en las recargas en segundo plano, para no volver a preguntar a cuántos se convoca cada pocos segundos.
  function take(dto: MatchCallUpDto, ask = true) {
    // Quien no puede ir (lesionado o sancionado): si estaba en lo enviado, el borrador ya lo quita.
    called.value = new Set(dto.entries.filter((e) => e.called && !(dto.canEdit && blocked(e))).map((e) => e.squadPlayerId));
    meet.value = savedMeet(dto);
    size.value = dto.size ?? null;
    // Una convocatoria nueva propone el campo del partido.
    if (!dto.id && dto.canEdit && dto.matchGround) meet.value.groundId = dto.matchGround.id;
    // Sin número fijo, se pregunta a cuántos se convoca antes de empezar (a una ya enviada, al modificarla).
    if (ask && dto.canEdit && !dto.closed && dto.status !== 'Published' && !dto.sizeFixed && dto.size == null) openSizeAsk();
  }

  const savedCalled = computed(() => new Set((data.value?.entries ?? []).filter((e) => e.called).map((e) => e.squadPlayerId)));
  // Lo que sale marcado: el borrador mientras se prepara o se modifica; con la lista fija, lo enviado.
  const shownCalled = computed(() => (editable.value ? called.value : savedCalled.value));
  const meetChanged = computed(() => {
    if (!data.value) return false;
    const saved = savedMeet(data.value);
    const now = meet.value;
    return saved.date !== now.date || saved.time !== now.time || saved.groundId !== now.groundId || (!now.groundId && saved.place !== now.place.trim());
  });
  const dirty = computed(() => {
    if (!data.value) return false;
    const saved = savedCalled.value;
    if (saved.size !== called.value.size || [...called.value].some((id) => !saved.has(id))) return true;
    if (size.value !== (data.value.size ?? null)) return true;
    return meetChanged.value || (data.value.notes ?? '') !== meet.value.notes.trim();
  });

  const over = computed(() => (size.value !== null ? Math.max(0, called.value.size - size.value) : 0));
  const missing = computed(() => (size.value !== null ? Math.max(0, size.value - called.value.size) : 0));
  const full = computed(() => size.value !== null && called.value.size >= size.value);
  const fullTitle = computed(() => `Ya tienes a los ${size.value} convocados: quita a alguno para meter a otro`);
  // Por qué no se puede guardar o enviar todavía por el número (los botones lo dicen al pasar por encima).
  const sizeBlocked = computed(() => {
    if (size.value === null) return 'Di primero a cuántos convocas';
    if (over.value > 0) return `La convocatoria es de ${size.value} y llevas ${called.value.size}: quita a ${over.value}`;
    return undefined;
  });

  // La cita como se guarda: día y hora juntos, y el sitio escrito solo si no se ha elegido un campo de la liga.
  const meetAtIso = computed(() => (meet.value.date ? new Date(`${meet.value.date}T${meet.value.time || '00:00'}`).toISOString() : null));
  const writtenPlace = computed(() => (meet.value.groundId ? null : meet.value.place.trim() || null));
  const writtenNotes = computed(() => meet.value.notes.trim() || null);

  /** Lo que se manda al guardar (publish: false) o al enviar (true). */
  const request = (publish: boolean): CallUpRequest => ({
    calledSquadPlayerIds: [...called.value],
    meetAt: meetAtIso.value,
    meetGroundId: meet.value.groundId,
    meetPlace: writtenPlace.value,
    notes: writtenNotes.value,
    publish,
    size: size.value,
  });

  return {
    called, meet, size, sizeAskOpen, sizeDraft, openSizeAsk, confirmSize, take, savedCalled, shownCalled, meetChanged, dirty,
    over, missing, full, fullTitle, sizeBlocked, meetAtIso, writtenPlace, writtenNotes, request,
  };
}

export type CallUpDraft = ReturnType<typeof useCallUpDraft>;

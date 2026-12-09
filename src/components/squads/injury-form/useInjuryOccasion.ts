import { computed, ref, shallowRef, type Ref } from 'vue';
import type { InjuryOccasionDto } from '@/types/api';
import type { InjuryFormMode, InjuryFormPreset, Where } from './injuryForm';
import { kindOccasionsOf, occasionOptionsOf, selectedOccasionOf, startedMinOf } from './injuryForm';

/**
 * Dónde se lesionó: un partido del equipo o un entrenamiento de la plantilla (ya empezados) o en otro sitio. Al elegir el
 * sitio de una lesión nueva el parte se pone en su día (setStart); se puede mover después, pero nunca a antes.
 */
export function useInjuryOccasion(opts: {
  occasions: Readonly<Ref<InjuryOccasionDto[] | null>>;
  today: string;
  mode: () => InjuryFormMode;
  startMin: () => string | undefined;
  preset: () => InjuryFormPreset | null | undefined;
  setStart: (day: string) => void;
}) {
  const { occasions, today, mode, startMin, preset, setStart } = opts;
  const where = ref<Where>('None');
  const occasionId = ref<string | null>(null);
  // El sitio con el que se abre (el de la lesión o el que viene dado): sigue elegible aunque ya no salga en la lista (la
  // lesión que viene de la temporada anterior).
  const initialOccasion = shallowRef<InjuryOccasionDto | null>(null);
  const lockOccasion = computed(() => !!preset()?.lockOccasion && !!initialOccasion.value);

  const kindOccasions = computed(() => kindOccasionsOf(occasions.value, where.value, today, startMin()));
  const occasionOptions = computed(() => occasionOptionsOf(kindOccasions.value, initialOccasion.value, where.value));
  const selectedOccasion = computed<InjuryOccasionDto | null>(() => selectedOccasionOf(occasions.value, occasionId.value, initialOccasion.value, where.value));
  const startedMin = computed(() => startedMinOf(startMin(), selectedOccasion.value?.day));

  function startOccasion(occasion: InjuryOccasionDto | null) {
    initialOccasion.value = occasion;
    where.value = occasion?.kind ?? 'None';
    occasionId.value = occasion?.id ?? null;
  }

  function chooseWhere(next: Where) {
    where.value = next;
    occasionId.value = initialOccasion.value?.kind === next ? initialOccasion.value.id : null;
  }

  // En una lesión nueva o una recaída el parte se pone el día del partido o del entrenamiento; al corregir, la fecha se deja
  // como está (si queda antes, se avisa).
  function chooseOccasion(id: string | null) {
    occasionId.value = id;
    const o = selectedOccasion.value;
    if (!o || mode() === 'edit') return;
    setStart(o.day > today ? today : o.day);
  }

  function useOccasionDay() {
    const o = selectedOccasion.value;
    if (!o) return;
    setStart(o.day);
  }

  return { where, occasionId, initialOccasion, lockOccasion, occasionOptions, selectedOccasion, startedMin, startOccasion, chooseWhere, chooseOccasion, useOccasionDay };
}

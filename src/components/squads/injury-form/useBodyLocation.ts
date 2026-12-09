import { computed, type Ref } from 'vue';
import type { ChoiceOption } from '@/components/ui/choice';
import type { BodySiteDto, InjuryTypeDto } from '@/types/api';
import { describeLocation, kindQuestions, offeredSites, siteSelectOptions } from '@/utils/injuryAnatomy';
import type { InjuryFormFields } from './injuryForm';

/**
 * Dónde fue en el cuerpo: lo que pregunta el tipo (el músculo, el hueso, qué rodilla…), con su lado si es par, y lo que se
 * manda de ello. Al cambiar de tipo se conserva lo que siga valiendo.
 */
export function useBodyLocation(
  form: InjuryFormFields,
  lists: { types: Readonly<Ref<InjuryTypeDto[]>>; sites: Readonly<Ref<BodySiteDto[]>>; sitesLoaded: Readonly<Ref<boolean>>; initialSite: Readonly<Ref<string | null>> },
) {
  const { types, sites, sitesLoaded, initialSite } = lists;
  const typeDef = computed(() => types.value.find((t) => t.type === form.type) ?? null);
  const asksSite = computed(() => !!typeDef.value && (!!typeDef.value.baseSite || !!typeDef.value.siteKind));
  const siteByCode = computed(() => new Map(sites.value.map((s) => [s.code, s])));
  const baseSite = computed(() => (typeDef.value?.baseSite ? (siteByCode.value.get(typeDef.value.baseSite) ?? null) : null));
  const offered = computed(() => (typeDef.value ? offeredSites(typeDef.value, sites.value, initialSite.value) : []));
  // Con sitio fijo y sin precisar, el fijo.
  const chosenSite = computed(() => (form.site ? (siteByCode.value.get(form.site) ?? null) : baseSite.value));
  // El lado sale del sitio fijo si lo hay (la rodilla del ligamento cruzado) y, si no, del elegido.
  const sideSite = computed(() => baseSite.value ?? chosenSite.value);
  const asksSide = computed(() => asksSite.value && !!sideSite.value?.paired);
  const siteOptions = computed(() => siteSelectOptions(offered.value, sites.value));
  // Lo que precisa el sitio fijo, a la vista si son pocas; si el administrador puso muchas, en un desplegable.
  const refineOptions = computed<ChoiceOption<string>[]>(() =>
    baseSite.value ? [{ value: baseSite.value.code, label: 'Sin precisar' }, ...offered.value.map((s) => ({ value: s.code, label: s.label }))] : [],
  );
  const refineQuestion = computed(() => {
    const kinds = new Set(offered.value.map((s) => s.kind));
    return kinds.size === 1 ? kindQuestions[[...kinds][0]] : '¿Se sabe más?';
  });
  const locationPreview = computed(() => (asksSite.value ? describeLocation(chosenSite.value, sideSite.value, asksSide.value ? form.side : null) : null));

  // Al cambiar de tipo se conserva lo que siga valiendo (el músculo, de la contractura a la rotura fibrilar) y se quita lo
  // que no; con sitio fijo, sin precisar.
  function fitLocation() {
    const t = typeDef.value;
    if (!t || !sitesLoaded.value) return;
    if (!asksSite.value) {
      form.site = null;
      form.side = null;
      form.mechanism = 'Unknown';
    } else if (!form.site || (form.site !== t.baseSite && !offered.value.some((s) => s.code === form.site))) {
      form.site = t.baseSite ?? null;
    }
    if (!asksSide.value) form.side = null;
    if (!t.graded) form.grade = 'Unknown';
  }

  function chooseSite(code: string | null) {
    form.site = code;
    if (!asksSide.value) form.side = null;
  }

  // Lo que no pregunta el tipo no se manda.
  const locationFields = () => ({
    site: asksSite.value ? (chosenSite.value?.code ?? null) : null,
    side: asksSide.value ? form.side : null,
    grade: typeDef.value?.graded && form.grade !== 'Unknown' ? form.grade : null,
    mechanism: asksSite.value && form.mechanism !== 'Unknown' ? form.mechanism : null,
  });

  return { typeDef, asksSite, baseSite, offered, chosenSite, sideSite, asksSide, siteOptions, refineOptions, refineQuestion, locationPreview, fitLocation, chooseSite, locationFields };
}

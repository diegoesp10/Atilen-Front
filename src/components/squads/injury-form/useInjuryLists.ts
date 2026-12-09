import { ref, shallowRef } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import type { BodySiteDto, InjuryOccasionDto, InjuryTypeDto } from '@/types/api';

/**
 * Las listas del formulario, que se piden al abrirlo: los tipos de lesión, los sitios del cuerpo y los partidos y
 * entrenamientos de la plantilla. Cada una puede fallar por su lado; lo que dependa de los tipos y los sitios lo hace quien
 * abre el formulario (en el mismo paso, sin pintar entre medias).
 */
export function useInjuryLists(squadId: () => string) {
  const types = shallowRef<InjuryTypeDto[]>([]);
  const typesLoaded = ref(false);
  const sites = shallowRef<BodySiteDto[]>([]);
  const sitesLoaded = ref(false);
  const sitesError = ref<string | null>(null);
  // null mientras se cargan.
  const occasions = shallowRef<InjuryOccasionDto[] | null>(null);
  const occasionsError = ref<string | null>(null);

  async function loadLists(then: { types: (list: InjuryTypeDto[]) => void; typesFailed: (message: string) => void; sites: () => void }) {
    occasions.value = null;
    occasionsError.value = null;
    sitesError.value = null;
    const [typeList, occasionList, siteList] = await Promise.allSettled([
      api.squads.injuryTypes(),
      api.squads.injuryOccasions(squadId()),
      api.squads.bodySites(),
    ]);
    if (typeList.status === 'fulfilled') {
      types.value = typeList.value;
      typesLoaded.value = true;
      then.types(typeList.value);
    } else {
      then.typesFailed(errorMessage(typeList.reason));
    }
    if (siteList.status === 'fulfilled') {
      sites.value = siteList.value;
      sitesLoaded.value = true;
    } else {
      sitesError.value = errorMessage(siteList.reason);
    }
    then.sites();
    if (occasionList.status === 'fulfilled') occasions.value = occasionList.value;
    else {
      occasions.value = [];
      occasionsError.value = errorMessage(occasionList.reason);
    }
  }

  return { types, typesLoaded, sites, sitesLoaded, sitesError, occasions, occasionsError, loadLists };
}

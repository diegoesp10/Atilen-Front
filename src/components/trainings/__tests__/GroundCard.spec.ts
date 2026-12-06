import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import GroundCard from '@/components/trainings/GroundCard.vue';
import { openStreetMapCopyrightUrl } from '@/legal/entity';
import type { GroundDto } from '@/types/api';

const ground = (overrides: Partial<GroundDto> = {}): GroundDto => ({
  id: 'g1',
  name: 'Hermanos Llana',
  address: 'Calle Río Nalón 1, 33010 Oviedo',
  locality: 'Oviedo',
  latitude: 43.36,
  longitude: -5.85,
  located: true,
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=43.36%2C-5.85',
  homeTeams: [],
  ...overrides,
});

const unlocated = () =>
  ground({
    address: null,
    locality: null,
    latitude: null,
    longitude: null,
    located: false,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Campo%20de%20f%C3%BAtbol%20Hermanos%20Llana%2C%20Asturias',
  });

const credit = (wrapper: ReturnType<typeof mount>) => wrapper.find(`a[href="${openStreetMapCopyrightUrl}"]`);

describe('GroundCard', () => {
  it('con la ubicación de OpenStreetMap, la cita al lado enlazada a su licencia', () => {
    const wrapper = mount(GroundCard, { props: { ground: ground() } });

    expect(wrapper.text()).toContain('Calle Río Nalón 1, 33010 Oviedo');
    expect(wrapper.text()).toContain('Ver en el mapa');
    expect(credit(wrapper).text()).toBe('OpenStreetMap');
    expect(credit(wrapper).attributes('target')).toBe('_blank');
  });

  it('sin ubicación no hay nada que atribuir: el mapa busca el campo por su nombre', () => {
    const wrapper = mount(GroundCard, { props: { ground: unlocated() } });

    expect(wrapper.text()).toContain('Buscar en el mapa');
    expect(credit(wrapper).exists()).toBe(false);
  });

  it('un sitio escrito a mano no sale de OpenStreetMap', () => {
    const wrapper = mount(GroundCard, { props: { place: 'Polideportivo de La Corredoria' } });

    expect(wrapper.text()).toContain('Polideportivo de La Corredoria');
    expect(credit(wrapper).exists()).toBe(false);
  });
});

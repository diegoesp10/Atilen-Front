import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import TerritoryLeagueSelect from '@/components/competitions/TerritoryLeagueSelect.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import { MY_CLUB_GROUP } from '@/composables/useMyClub';
import type { TerritoryDto } from '@/types/api';
import type { TerritoryOption } from '@/utils/territories';

const NATIONAL: TerritoryDto = { id: 'nac', name: 'Nacional', kind: 'National' };
const ASTURIAS: TerritoryDto = { id: 'ast', name: 'Asturias', kind: 'Regional' };
const GALICIA: TerritoryDto = { id: 'gal', name: 'Galicia', kind: 'Regional' };

const option = (value: string, territory: TerritoryDto, group: string = territory.name): TerritoryOption => ({ value, label: value, group, territory });

const leagues = [
  option('1ª RFEF', NATIONAL),
  option('2ª RFEF', NATIONAL),
  option('3ª RFEF', NATIONAL),
  option('Regional Preferente', ASTURIAS),
  option('1ª Asturfútbol', ASTURIAS),
];

function mountWith(modelValue: string | null, options: TerritoryOption[] = leagues, extra: Record<string, unknown> = {}) {
  const wrapper = mount(TerritoryLeagueSelect, { props: { id: 'prueba', modelValue, options, ...extra } });
  const [territory, league] = wrapper.findAllComponents(SearchSelect);
  return { wrapper, territory, league };
}

describe('elegir el ámbito y luego la liga', () => {
  it('el ámbito es el de la liga elegida y la liga solo ofrece las de ese ámbito', () => {
    const { wrapper, territory, league } = mountWith('Regional Preferente');

    expect(wrapper.text()).toContain('Ámbito');
    expect(wrapper.text()).toContain('Liga');
    expect(territory.props('modelValue')).toBe('ast');
    expect(territory.props('options')).toEqual([
      { value: 'nac', label: 'Nacional', hint: '3 ligas' },
      { value: 'ast', label: 'Asturias', hint: '2 ligas' },
    ]);
    expect(league.props('modelValue')).toBe('Regional Preferente');
    expect(league.props('options').map((o) => o.value)).toEqual(['Regional Preferente', '1ª Asturfútbol']);
  });

  it('al cambiar de ámbito pasa a la primera liga del nuevo', async () => {
    const { wrapper, territory } = mountWith('Regional Preferente');

    territory.vm.$emit('update:modelValue', 'nac');
    expect(wrapper.emitted('update:modelValue')).toEqual([['1ª RFEF']]);

    territory.vm.$emit('update:modelValue', 'ast');
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1);
  });

  it('la de tu club, que va arriba, es la que se elige al cambiar a su ámbito', () => {
    const mineFirst = [option('1ª Asturfútbol', ASTURIAS, MY_CLUB_GROUP), ...leagues.filter((l) => l.value !== '1ª Asturfútbol')];
    const { wrapper, territory } = mountWith('1ª RFEF', mineFirst);

    territory.vm.$emit('update:modelValue', 'ast');

    expect(wrapper.emitted('update:modelValue')).toEqual([['1ª Asturfútbol']]);
  });

  it('una comunidad nueva en los datos sale sola como ámbito', () => {
    const { territory } = mountWith('1ª RFEF', [...leagues, option('Preferente Galicia', GALICIA)]);

    expect(territory.props('options').map((o) => o.label)).toEqual(['Nacional', 'Asturias', 'Galicia']);
  });

  it('la liga elegida en su desplegable se avisa; la misma otra vez, no', () => {
    const { wrapper, league } = mountWith('1ª RFEF');

    league.vm.$emit('update:modelValue', '2ª RFEF');
    league.vm.$emit('update:modelValue', '1ª RFEF');

    expect(wrapper.emitted('update:modelValue')).toEqual([['2ª RFEF']]);
  });

  it('sin nada elegido, la liga espera al ámbito', () => {
    const { territory, league } = mountWith(null);

    expect(territory.props('modelValue')).toBeNull();
    expect(league.props('disabled')).toBe(true);
    expect(league.props('placeholder')).toBe('Elige antes el ámbito');
  });

  it('sirve igual para las categorías de los árbitros', () => {
    const { wrapper, territory, league } = mountWith('1ª RFEF', leagues, { label: 'Categoría', noun: ['categoría', 'categorías'] });

    expect(wrapper.text()).toContain('Categoría');
    expect(league.props('ariaLabel')).toBe('Categoría');
    expect(territory.props('options')[1].hint).toBe('2 categorías');
  });
});

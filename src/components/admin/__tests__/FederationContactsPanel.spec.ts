import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import FederationContactsPanel from '@/components/admin/FederationContactsPanel.vue';
import FederationList from '@/components/federations/FederationList.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import { adminApi } from '@/api/admin';
import type { Community, FederationDto, FederationsDto } from '@/types/federations';

vi.mock('@/api/admin', () => ({ adminApi: { federations: vi.fn(), setFederation: vi.fn() } }));

const NAMES: [Community, string][] = [
  ['Andalucia', 'Andalucía'],
  ['Asturias', 'Asturias'],
  ['Cantabria', 'Cantabria'],
  ['Ceuta', 'Ceuta'],
  ['Madrid', 'Madrid'],
  ['Melilla', 'Melilla'],
];

const federation = (community: Community | null, name: string, email: string | null = null, attention: string | null = null): FederationDto => ({
  community,
  name,
  email,
  attention,
  updatedAt: email ? '2026-12-05T10:00:00Z' : null,
});

const all = (emails: Partial<Record<Community | 'national', string>> = {}): FederationsDto => ({
  national: federation(null, 'Federación Nacional (RFEF)', emails.national ?? null),
  communities: NAMES.map(([c, n]) => federation(c, n, emails[c] ?? null)),
});

async function open(value: FederationsDto) {
  vi.mocked(adminApi.federations).mockResolvedValue(value);
  const wrapper = mount(FederationContactsPanel, { props: { token: 't' } });
  await flushPromises();
  return wrapper;
}

describe('pestaña «Federación» de la administración', () => {
  beforeEach(() => vi.clearAllMocks());

  it('enseña la nacional y, debajo, la de Asturias elegida al entrar, con cuántas comunidades tienen correo', async () => {
    const wrapper = await open(all({ national: 'competiciones@rfef.test', Asturias: 'competicion@rffpa.test' }));

    expect(wrapper.text()).toContain('Federación Nacional (RFEF)');
    expect(wrapper.getComponent(SearchSelect).props('modelValue')).toBe('Asturias');
    expect(wrapper.text()).toContain('1 de 6 con correo');
    const emails = wrapper.findAll('input[type="email"]').map((i) => (i.element as HTMLInputElement).value);
    expect(emails).toEqual(['competiciones@rfef.test', 'competicion@rffpa.test']);
  });

  it('en el desplegable se ve qué comunidades tienen correo y cuáles no', async () => {
    const wrapper = await open(all({ Asturias: 'competicion@rffpa.test' }));

    const options = wrapper.getComponent(SearchSelect).props('options');
    expect(options.find((o) => o.value === 'Asturias')?.hint).toBe('con correo');
    expect(options.find((o) => o.value === 'Ceuta')?.hint).toBe('sin correo');
    expect(options.map((o) => o.label)).toContain('Melilla');
  });

  it('guarda la nacional y la de la comunidad que se elija', async () => {
    const wrapper = await open(all());
    vi.mocked(adminApi.setFederation).mockResolvedValue(all({ national: 'competiciones@rfef.test' }));

    const [national] = wrapper.findAll('form');
    await national!.findAll('input')[0]!.setValue(' competiciones@rfef.test ');
    await national!.findAll('input')[1]!.setValue('Comité de Competición');
    await national!.trigger('submit');
    await flushPromises();
    expect(adminApi.setFederation).toHaveBeenCalledWith('t', null, 'competiciones@rfef.test', 'Comité de Competición');
    expect(wrapper.text()).toContain('Guardado el correo de la Federación Nacional.');

    wrapper.getComponent(SearchSelect).vm.$emit('update:modelValue', 'Madrid');
    await flushPromises();
    expect(wrapper.findAll('h3').map((h) => h.text())).toContain('Madrid');

    vi.mocked(adminApi.setFederation).mockResolvedValue(all({ national: 'competiciones@rfef.test', Madrid: 'competicion@rffm.test' }));
    const community = wrapper.findAll('form')[1]!;
    await community.find('input[type="email"]').setValue('competicion@rffm.test');
    await community.trigger('submit');
    await flushPromises();
    expect(adminApi.setFederation).toHaveBeenLastCalledWith('t', 'Madrid', 'competicion@rffm.test', null);
    expect(wrapper.text()).toContain('Guardado el correo de la federación de Madrid.');
  });

  it('la sesión caducada avisa para volver a entrar', async () => {
    vi.mocked(adminApi.federations).mockRejectedValue({ status: 401 });
    const wrapper = mount(FederationContactsPanel, { props: { token: 't' } });
    await flushPromises();

    expect(wrapper.emitted('unauthorized')).toHaveLength(1);
  });
});

describe('las federaciones de un equipo', () => {
  const national = federation(null, 'Federación Nacional (RFEF)', 'competiciones@rfef.test', 'Comité de Competición');
  const asturias = federation('Asturias', 'Asturias');

  it('enseña la nacional y la de su comunidad y marca la del partido', () => {
    const wrapper = mount(FederationList, { props: { national, regional: asturias, target: national } });

    const rows = wrapper.findAll('li');
    expect(rows).toHaveLength(2);
    expect(rows[0]!.text()).toContain('Para este partido');
    expect(rows[0]!.text()).toContain('A la atención de Comité de Competición');
    expect(rows[1]!.text()).toContain('Sin correo en la app');
    expect(rows[1]!.text()).not.toContain('Para este partido');
  });

  it('si el partido es de una liga de otra comunidad, sale también esa', () => {
    const wrapper = mount(FederationList, { props: { national, regional: asturias, target: federation('Cantabria', 'Cantabria', 'competicion@rfcf.test') } });

    const rows = wrapper.findAll('li');
    expect(rows).toHaveLength(3);
    expect(rows[2]!.text()).toContain('De la liga del partido');
    expect(rows[2]!.text()).toContain('Para este partido');
  });
});

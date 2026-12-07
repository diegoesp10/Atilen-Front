import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import FederationRosterImport from '@/components/squads/FederationRosterImport.vue';
import FederationRosterModal from '@/components/squads/FederationRosterModal.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import { confirmState, settleConfirm } from '@/composables/useConfirm';
import type { SquadDetailDto } from '@/types/api';
import type { FederationNewPlayerDto, FederationRosterPreviewDto, FederationRosterSourceDto } from '@/types/federations';

const source = (overrides: Partial<FederationRosterSourceDto> = {}): FederationRosterSourceDto => ({
  community: 'Asturias',
  communityName: 'Asturias',
  availability: 'Available',
  category: 'Tercera Asturfútbol',
  ...overrides,
});

const newPlayer = (fullName: string, overrides: Partial<FederationNewPlayerDto> = {}): FederationNewPlayerDto => ({
  fullName,
  suggestedPosition: null,
  possibleMatch: null,
  givenNameOnly: false,
  ...overrides,
});

const preview = (overrides: Partial<FederationRosterPreviewDto> = {}): FederationRosterPreviewDto => ({
  community: 'Asturias',
  communityName: 'Asturias',
  published: 22,
  alreadyIn: 19,
  new: [],
  left: [],
  unclear: [],
  ...overrides,
});

const detail = { players: [], leftPlayers: [] } as unknown as SquadDetailDto;

async function renderBlock(value: FederationRosterSourceDto) {
  vi.spyOn(api.squads, 'federationRosterSource').mockResolvedValue(value);
  const wrapper = mount(FederationRosterImport, { props: { squadId: 'squad-1' }, global: { stubs: { teleport: true } } });
  await flushPromises();
  return wrapper;
}

const importButton = (wrapper: VueWrapper) => wrapper.findAll('button').find((b) => b.text().includes('Importar fichas de la federación'))!;

describe('«Proveedor de datos»: fichas de la federación de la comunidad del equipo', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    if (confirmState.open) settleConfirm(false);
  });

  it('enseña la comunidad junto al botón y la explicación solo tras la «i»', async () => {
    const wrapper = await renderBlock(source());

    expect(wrapper.text()).toContain('Asturias');
    expect(importButton(wrapper).attributes('disabled')).toBeUndefined();
    expect(wrapper.text()).not.toContain('futbolasturiano');
    expect(wrapper.find('button[aria-label="Cómo se traen las fichas de la federación"]').exists()).toBe(true);
  });

  it('en una comunidad cuya federación aún no se lee lo dice y no deja importar', async () => {
    const wrapper = await renderBlock(source({ community: 'Galicia', communityName: 'Galicia', availability: 'NoSource' }));

    expect(wrapper.text()).toContain('Todavía no podemos traer las fichas de la federación de Galicia');
    expect(importButton(wrapper).attributes('disabled')).toBeDefined();
  });

  it('si la federación no publica esa categoría, lo dice con la categoría', async () => {
    const wrapper = await renderBlock(source({ availability: 'NotPublished', category: 'Segunda Federación' }));

    expect(wrapper.text()).toContain('La federación de Asturias no publica las fichas de los equipos de Segunda Federación.');
  });

  it('avisa de que puede tardar antes de consultar y, sin fichas nuevas, lo dice contando las de baja', async () => {
    const wrapper = await renderBlock(source());
    const check = vi.spyOn(api.squads, 'previewFederationRoster').mockResolvedValue(preview({ left: [{ squadPlayerId: 'p9', fullName: 'Hugo Cueva' }] }));

    await importButton(wrapper).trigger('click');
    expect(confirmState.title).toBe('Importar fichas de la federación de Asturias');
    expect(confirmState.message).toContain('Puede tardar uno o dos minutos');
    settleConfirm(true);
    await flushPromises();

    expect(check).toHaveBeenCalledWith('squad-1');
    const [notice] = wrapper.emitted('notice')![0] as [string];
    expect(notice).toContain('Ya tienes todas las fichas que publica la federación de Asturias (22).');
    expect(notice).toContain('Una es de un jugador que diste de baja');
  });

  it('si se cancela el aviso, no consulta la web de la federación', async () => {
    const wrapper = await renderBlock(source());
    const check = vi.spyOn(api.squads, 'previewFederationRoster');

    await importButton(wrapper).trigger('click');
    settleConfirm(false);
    await flushPromises();

    expect(check).not.toHaveBeenCalled();
  });
});

describe('ventana de las fichas nuevas de la federación', () => {
  afterEach(() => vi.restoreAllMocks());

  const render = (value: FederationRosterPreviewDto) =>
    mount(FederationRosterModal, { props: { open: true, squadId: 'squad-1', preview: value }, global: { stubs: { teleport: true } } });

  const addButton = (wrapper: ReturnType<typeof render>) => wrapper.findAll('button').find((b) => b.text().startsWith('Añadir'))!;

  it('marca las nuevas con la posición de su ficha publicada y deja sin marcar las dudosas', () => {
    const wrapper = render(preview({
      new: [
        newPlayer('Marcos Alonso Criado', { suggestedPosition: 'Defender' }),
        newPlayer('Lucas Paredes Rivera', { possibleMatch: 'Lucas Paredes' }),
        newPlayer('Hugo', { givenNameOnly: true }),
      ],
    }));

    const boxes = wrapper.findAll('input[type="checkbox"]').map((b) => (b.element as HTMLInputElement).checked);
    expect(boxes).toEqual([true, false, false]);
    expect(wrapper.findAllComponents(SearchSelect)[0]!.props('modelValue')).toBe('Defender');
    expect(wrapper.text()).toContain('¿Es Lucas Paredes?');
    expect(wrapper.text()).toContain('solo publica su nombre de pila');
    expect(addButton(wrapper).text()).toBe('Añadir 1 ficha');
  });

  it('no deja añadir hasta elegir la posición de cada ficha marcada y manda las elegidas', async () => {
    const wrapper = render(preview({ new: [newPlayer('Marcos Alonso Criado', { suggestedPosition: 'Defender' }), newPlayer('Ignacio Cabal González')] }));
    const save = vi.spyOn(api.squads, 'importFederationRoster').mockResolvedValue(detail);

    expect(addButton(wrapper).attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('Falta la posición de una ficha');

    wrapper.findAllComponents(SearchSelect)[1]!.vm.$emit('update:modelValue', 'Forward');
    await flushPromises();
    expect(addButton(wrapper).attributes('disabled')).toBeUndefined();

    await addButton(wrapper).trigger('click');
    await flushPromises();

    expect(save).toHaveBeenCalledWith('squad-1', [
      { fullName: 'Marcos Alonso Criado', position: 'Defender' },
      { fullName: 'Ignacio Cabal González', position: 'Forward' },
    ]);
    expect(wrapper.emitted('imported')![0]).toEqual([detail, 2]);
  });

  it('enseña aparte las que hay que aclarar y las de los jugadores dados de baja, sin dejarlas añadir', () => {
    const wrapper = render(preview({
      unclear: [{ fullName: 'Pablo García Martínez', squadPlayerId: 'p1', squadPlayerName: 'Pablo García' }],
      left: [{ squadPlayerId: 'p2', fullName: 'Aldo Ibáñez Soto' }],
    }));

    expect(wrapper.text()).toContain('Por aclarar · 1');
    expect(wrapper.text()).toContain('¿Pablo García?');
    expect(wrapper.text()).toContain('De baja · 1');
    expect(wrapper.text()).toContain('Aldo Ibáñez Soto');
    expect(wrapper.findAll('input[type="checkbox"]')).toHaveLength(0);
    expect(wrapper.findAll('button').some((b) => b.text().startsWith('Añadir'))).toBe(false);
  });
});

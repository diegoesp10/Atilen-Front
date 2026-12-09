import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { useAlertsStore } from '@/stores/alerts';
import { clubAccount, coachAccount, fakeJwt, storeSession } from '@/test/factories';
import type { AccountDto, AlertDto, ClubAlertsDto, ClubLicenseDto, LicensingStatusDto } from '@/types/api';
import AlertsView from '@/views/AlertsView.vue';

// «Avisos» (/avisos): lo de la campanita entero. Arriba lo pendiente de la cuenta con sus pasos; debajo los avisos del
// servidor, nuevos y anteriores, y cada uno lleva a lo que avisa (09-12-2026).

enableAutoUnmount(afterEach);

const EMAIL = 'prueba@prueba.com';

const alert = (id: string, over: Partial<AlertDto> = {}): AlertDto => ({
  id,
  kind: 'MatchCallUp',
  title: `Vas convocado ${id}`,
  message: 'Entras en la convocatoria del partido del sábado.',
  link: '/mi-agenda/convocatorias',
  dueOn: null,
  createdAt: '2026-12-05T10:00:00Z',
  seen: false,
  read: false,
  resolved: false,
  ...over,
});

const bellOf = (alerts: AlertDto[]): ClubAlertsDto => ({
  unread: alerts.filter((a) => !a.seen && !a.resolved).length,
  alerts,
  stamp: alerts.map((a) => a.id).join('|'),
});

async function open(
  account: AccountDto,
  alerts: AlertDto[] = [],
  { query = {} as Record<string, string>, licenses = [] as ClubLicenseDto[], preloaded = false } = {},
) {
  storeSession({ token: fakeJwt({ email: EMAIL }), account });
  vi.spyOn(api.alerts, 'mine').mockResolvedValue(bellOf(alerts));
  const seen = vi.spyOn(api.alerts, 'seen').mockImplementation(async (ids) =>
    bellOf(alerts.map((a) => (ids.includes(a.id) ? { ...a, seen: true } : a))));
  const read = vi.spyOn(api.alerts, 'read').mockResolvedValue(bellOf(alerts));
  const readAll = vi.spyOn(api.alerts, 'readAll').mockResolvedValue(bellOf(alerts.map((a) => ({ ...a, seen: true, read: true }))));
  vi.spyOn(api.licensing, 'status').mockResolvedValue({ licenses } as unknown as LicensingStatusDto);

  const page = { render: () => null };
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/avisos', name: 'alerts', component: AlertsView },
      { path: '/:pathMatch(.*)*', component: page },
    ],
  });
  await router.push({ name: 'alerts', query });
  // Lo normal al venir de la campanita: los avisos ya están cargados antes de pintar la página.
  if (preloaded) await useAlertsStore().load();
  const wrapper = mount({ template: '<RouterView />' }, { global: { plugins: [router], stubs: { InfoTip: true } }, attachTo: document.body });
  await flushPromises();
  await flushPromises();
  return { wrapper, router, seen, read, readAll };
}

let scrolled: ReturnType<typeof vi.fn<(arg?: boolean | ScrollIntoViewOptions) => void>>;

describe('página «Avisos»', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    scrolled = vi.fn<(arg?: boolean | ScrollIntoViewOptions) => void>();
    HTMLElement.prototype.scrollIntoView = scrolled;
  });

  it('sin verificar: arriba la ficha de la cuenta con lo que hay que hacer y su botón; debajo, los nuevos y los anteriores', async () => {
    const { wrapper, seen } = await open({ ...clubAccount(), verifiedAt: null }, [
      alert('nuevo'),
      alert('visto', { seen: true, read: true, title: 'Pase recibido', kind: 'PassReceived', link: '/mis-pases' }),
    ]);

    const card = wrapper.get('[data-alert-key="verify-account"]');
    expect(card.text()).toContain('Verifica tu cuenta');
    expect(card.text()).toContain(`Abre el correo de Atilen que te llegó a ${EMAIL}.`);
    expect(card.findAll('ol > li')).toHaveLength(3);
    expect(card.get('button.btn-secondary').text()).toBe('Mandarme otro correo');

    expect(wrapper.get('#alerts-new').element.parentElement!.textContent).toContain('Vas convocado nuevo');
    expect(wrapper.get('#alerts-earlier').element.parentElement!.textContent).toContain('Pase recibido');
    expect(wrapper.get('[data-alert-key="nuevo"]').text()).toContain('Nuevo');
    // Entrar es verlos, como abrir la campanita.
    expect(seen).toHaveBeenCalledWith(['nuevo']);
    // Sigue en «Nuevos» aunque ya cuente como visto.
    expect(wrapper.get('#alerts-new').element.parentElement!.textContent).toContain('Vas convocado nuevo');
  });

  it('pulsar uno del servidor lleva a lo que avisa y lo deja leído', async () => {
    const { wrapper, router, read } = await open(clubAccount(), [alert('conv')]);

    await wrapper.get('[data-alert-key="conv"]').trigger('click');
    await flushPromises();

    expect(read).toHaveBeenCalledWith('conv');
    expect(router.currentRoute.value.fullPath).toBe('/mi-agenda/convocatorias');
  });

  it('uno que no lleva a ninguna página se lee aquí: no es un botón', async () => {
    const { wrapper } = await open(clubAccount(), [alert('suelto', { link: null })]);

    const card = wrapper.get('[data-alert-key="suelto"]');
    expect(card.element.tagName).toBe('DIV');
    expect(card.text()).not.toContain('Ir al aviso');
  });

  it('?ver= señala el que se pulsó en la campanita y baja hasta él', async () => {
    const { wrapper } = await open({ ...clubAccount(), verifiedAt: null }, [alert('a'), alert('b')], { query: { ver: 'b' } });

    const target = wrapper.get('[data-alert-key="b"]');
    expect(target.classes()).toContain('ring-2');
    expect(wrapper.get('[data-alert-key="a"]').classes()).not.toContain('ring-2');
    expect(wrapper.get('[data-alert-key="verify-account"]').classes()).not.toContain('ring-2');
    expect(scrolled.mock.contexts).toContain(target.element);
    expect(document.activeElement).toBe(target.element);
  });

  it('también baja hasta él si los avisos ya estaban cargados (al venir de la campanita)', async () => {
    const { wrapper } = await open(clubAccount(), [alert('a'), alert('b')], { query: { ver: 'b' }, preloaded: true });

    const target = wrapper.get('[data-alert-key="b"]');
    expect(scrolled.mock.contexts).toContain(target.element);
    expect(document.activeElement).toBe(target.element);
  });

  it('«Sin leer» deja solo los no leídos y «Marcar todo como leído» los lee todos', async () => {
    const { wrapper, readAll } = await open(clubAccount(), [alert('sin-leer'), alert('leido', { seen: true, read: true })]);

    await wrapper.findAll('button').find((b) => b.text().startsWith('Sin leer'))!.trigger('click');
    expect(wrapper.find('[data-alert-key="sin-leer"]').exists()).toBe(true);
    expect(wrapper.find('[data-alert-key="leido"]').exists()).toBe(false);

    await wrapper.findAll('button').find((b) => b.text() === 'Marcar todo como leído')!.trigger('click');
    await flushPromises();
    expect(readAll).toHaveBeenCalledOnce();
    expect(wrapper.text()).toContain('Los has leído todos.');
    expect(wrapper.findAll('button').some((b) => b.text() === 'Marcar todo como leído')).toBe(false);
  });

  it('al técnico, la prueba de su club que acaba, con lo que tiene que hacer', async () => {
    const trial = { clubId: 'club-1', clubName: 'CD Vallobín', status: 'Trial', validUntil: '2026-12-12', daysLeft: 3, autoRenew: false, teams: [{ teamName: 'Vallobín' }] } as ClubLicenseDto;
    const { wrapper } = await open(coachAccount(), [], { licenses: [trial] });

    const card = wrapper.get('[data-alert-key="license-ending:club-1:2026-12-12"]');
    expect(card.text()).toContain('La prueba de CD Vallobín acaba en 3 días');
    expect(card.text()).toContain('Recuérdale a CD Vallobín que contrate la licencia');
    expect(card.text()).toContain('dejarás de ver los datos privados de Vallobín');
  });

  it('sin nada pendiente ni avisos, lo dice', async () => {
    const { wrapper } = await open(clubAccount());

    expect(wrapper.text()).toContain('No tienes avisos');
    expect(wrapper.find('[data-alert-key]').exists()).toBe(false);
  });
});

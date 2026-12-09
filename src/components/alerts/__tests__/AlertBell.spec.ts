import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import AlertBell from '@/components/alerts/AlertBell.vue';
import ToastHost from '@/components/ui/ToastHost.vue';
import { toasts } from '@/composables/useToast';
import { clubAccount, coachAccount, fakeJwt, storeSession } from '@/test/factories';
import type { AccountDto, AlertDto, ClubAlertsDto, ClubLicenseDto, LicensingStatusDto } from '@/types/api';

enableAutoUnmount(afterEach);

const EMAIL = 'prueba@prueba.com';
const TOO_SOON = 'El correo para verificar la cuenta se acaba de mandar: espera un par de minutos antes de pedir otro (como mucho 5 al día).';

const serverAlert = (id: string, link: string | null = null): AlertDto => ({
  id,
  kind: 'MatchCallUp',
  title: `Convocatoria ${id}`,
  message: 'Tienes una convocatoria nueva',
  link,
  dueOn: null,
  createdAt: '2026-12-05T10:00:00Z',
  seen: false,
  read: false,
  resolved: false,
});
const bellOf = (ids: string[]): ClubAlertsDto => ({ unread: ids.length, alerts: ids.map((id) => serverAlert(id)), stamp: ids.join('|') });
// Lo que responde el servidor al verlos: los mismos, ya vistos.
const seenBellOf = (ids: string[]): ClubAlertsDto => ({ unread: 0, alerts: ids.map((id) => ({ ...serverAlert(id), seen: true })), stamp: `${ids.join('|')}|visto` });

const trial = (daysLeft: number) =>
  ({
    clubId: 'club-1',
    clubName: 'CD Vallobín',
    status: 'Trial',
    validUntil: '2026-12-12',
    daysLeft,
    autoRenew: false,
    teams: [{ teamName: 'Vallobín' }],
  }) as ClubLicenseDto;

function setup(account: AccountDto, { alerts = [] as string[], licenses = [] as ClubLicenseDto[] } = {}) {
  storeSession({ token: fakeJwt({ email: EMAIL }), account });
  vi.spyOn(api.alerts, 'mine').mockResolvedValue(bellOf(alerts));
  vi.spyOn(api.alerts, 'seen').mockResolvedValue(seenBellOf(alerts));
  vi.spyOn(api.licensing, 'status').mockResolvedValue({ licenses } as unknown as LicensingStatusDto);
  const page = { render: () => null };
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: page },
      { path: '/avisos', name: 'alerts', component: page },
      { path: '/:pathMatch(.*)*', component: page },
    ],
  });
  // La campanita y la pila de avisos flotantes, como en la cabecera de la app.
  const Shell = defineComponent({ render: () => [h(AlertBell), h(ToastHost)] });
  const wrapper = mount(Shell, { global: { plugins: [router] }, attachTo: document.body });
  return { wrapper, router };
}

type Wrapper = ReturnType<typeof setup>['wrapper'];
const bellButton = (wrapper: Wrapper) => wrapper.get('button[aria-haspopup="dialog"]');
const panel = (wrapper: Wrapper) => wrapper.find('[role="dialog"][aria-label="Avisos"]');
const notice = (wrapper: Wrapper, key: string) => wrapper.find(`[data-notice="${key}"]`);
const resendButton = (wrapper: Wrapper) => notice(wrapper, 'verify-account').get('button.btn-secondary');
// La pila de avisos flotantes va a <body>.
const shownToast = (kind: string) => document.body.querySelector(`[data-testid="toast-host"] li[data-kind="${kind}"]`)?.textContent ?? '';

async function openBell(wrapper: Wrapper) {
  await bellButton(wrapper).trigger('click');
  await flushPromises();
}

describe('campanita: avisos de la cuenta', () => {
  it('sin verificar, el aviso cuenta en el número hasta que se abre y dice a qué correo llegó el enlace', async () => {
    const { wrapper } = setup({ ...clubAccount(), verifiedAt: null });
    await flushPromises();

    expect(bellButton(wrapper).attributes('aria-label')).toBe('Avisos: 1 sin leer');
    expect(bellButton(wrapper).text()).toBe('1');

    await openBell(wrapper);

    const verify = notice(wrapper, 'verify-account');
    expect(verify.text()).toContain('Verifica tu cuenta');
    expect(verify.text()).toContain('Cuenta · verificación');
    expect(verify.text()).toContain(`Abre el enlace del correo que te mandamos al darte de alta a ${EMAIL}.`);
    expect(resendButton(wrapper).text()).toBe('Mandarme otro correo');
    expect(verify.find('.bg-danger').exists()).toBe(true);
    expect(bellButton(wrapper).attributes('aria-label')).toBe('Avisos');
    expect(panel(wrapper).text()).not.toContain('No tienes avisos');

    // Cerrada y vuelta a abrir: ya está visto, así que no sale aquí (sigue en «Avisos»).
    await openBell(wrapper);
    await openBell(wrapper);
    expect(notice(wrapper, 'verify-account').exists()).toBe(false);
    expect(panel(wrapper).text()).toContain('No tienes avisos nuevos. Los de antes, en «Ver todos los avisos».');
    expect(bellButton(wrapper).text()).toBe('');
  });

  it('«Mandarlo otra vez» desde la campanita: la confirma un aviso flotante «Correo enviado a…» y el aviso lo dice', async () => {
    const resend = vi.spyOn(api.auth, 'resendVerification').mockResolvedValue({ email: EMAIL });
    const { wrapper } = setup({ ...clubAccount(), verifiedAt: null });
    await openBell(wrapper);

    await resendButton(wrapper).trigger('click');
    await flushPromises();

    expect(resend).toHaveBeenCalledOnce();
    expect(panel(wrapper).exists()).toBe(true);
    expect(notice(wrapper, 'verify-account').text()).toContain(`Te hemos mandado el correo a ${EMAIL}: abre el enlace para verificar tu cuenta.`);
    expect(resendButton(wrapper).text()).toBe('Mandarlo otra vez');
    expect(toasts).toMatchObject([{ kind: 'success', title: `Correo enviado a ${EMAIL}` }]);
    expect(shownToast('success')).toContain(`Correo enviado a ${EMAIL}`);
  });

  it('en el móvil, con la campanita abierta, el aviso flotante sale abajo para no taparla', async () => {
    const viewport = (width: number) => (window as unknown as { happyDOM: { setViewport(v: { width: number; height: number }): void } }).happyDOM.setViewport({ width, height: 740 });
    viewport(375);
    try {
      vi.spyOn(api.auth, 'resendVerification').mockResolvedValue({ email: EMAIL });
      const { wrapper } = setup({ ...clubAccount(), verifiedAt: null });
      await openBell(wrapper);

      await resendButton(wrapper).trigger('click');
      await flushPromises();

      expect(shownToast('success')).toContain(`Correo enviado a ${EMAIL}`);
      expect(document.body.querySelector('[data-testid="toast-host"]')!.getAttribute('data-edge')).toBe('bottom');
    } finally {
      viewport(1024);
    }
  });

  it('pedirlo otra vez enseguida: el límite va en un aviso flotante, no en rojo dentro de la campanita', async () => {
    vi.spyOn(api.auth, 'resendVerification')
      .mockResolvedValueOnce({ email: EMAIL })
      .mockRejectedValueOnce(new ApiError(409, { detail: TOO_SOON, code: 'auth.verification_too_soon' }));
    const { wrapper } = setup({ ...clubAccount(), verifiedAt: null });
    await openBell(wrapper);

    await resendButton(wrapper).trigger('click');
    await flushPromises();
    await resendButton(wrapper).trigger('click');
    await flushPromises();

    // El aviso del límite sustituye al de «enviado»: no se apilan.
    expect(toasts).toMatchObject([{ kind: 'warning', message: TOO_SOON }]);
    expect(shownToast('warning')).toContain(TOO_SOON);
    expect(shownToast('success')).toBe('');
    expect(panel(wrapper).text()).not.toContain(TOO_SOON);
    expect(panel(wrapper).find('.text-danger-strong').exists()).toBe(false);
  });

  it('si ya estaba verificada (abrió el enlace en otro sitio), lo dice y el aviso se va', async () => {
    const account = { ...clubAccount(), verifiedAt: null };
    vi.spyOn(api.auth, 'resendVerification').mockRejectedValue(new ApiError(409, { detail: 'La cuenta ya está verificada.', code: 'auth.already_verified' }));
    const { wrapper } = setup(account);
    vi.spyOn(api.auth, 'me').mockResolvedValue({ ...account, verifiedAt: '2026-12-09T10:00:00Z' });
    await openBell(wrapper);

    await resendButton(wrapper).trigger('click');
    await flushPromises();

    expect(toasts).toMatchObject([{ kind: 'info', message: 'La cuenta ya está verificada.' }]);
    expect(notice(wrapper, 'verify-account').exists()).toBe(false);
  });

  it('verificada, sin avisos de la cuenta', async () => {
    const { wrapper } = setup(clubAccount());
    await openBell(wrapper);

    expect(notice(wrapper, 'verify-account').exists()).toBe(false);
    expect(panel(wrapper).text()).toContain('No tienes avisos.');
  });

  it('el número suma los del servidor y los de la cuenta; los de la cuenta van arriba', async () => {
    const { wrapper } = setup({ ...clubAccount(), verifiedAt: null }, { alerts: ['a', 'b'] });
    await flushPromises();

    expect(bellButton(wrapper).attributes('aria-label')).toBe('Avisos: 3 sin leer');

    await openBell(wrapper);
    const rows = panel(wrapper).findAll('ul > li');
    expect(rows[0]!.attributes('data-notice')).toBe('verify-account');
    expect(rows[1]!.text()).toContain('Convocatoria a');
  });

  it('al técnico le avisa de que la prueba de su club acaba, para que se lo recuerde', async () => {
    const { wrapper } = setup(coachAccount(), { licenses: [trial(3)] });
    await flushPromises();
    expect(bellButton(wrapper).attributes('aria-label')).toBe('Avisos: 1 sin leer');

    await openBell(wrapper);

    const ending = notice(wrapper, 'license-ending:club-1:2026-12-12');
    expect(ending.text()).toContain('La prueba de CD Vallobín acaba en 3 días');
    expect(ending.text()).toContain('Recuérdaselo a tu club para no perder el acceso.');
  });

  it('al club no le repite la prueba que acaba: ya le avisa el servidor, con sus días', async () => {
    const { wrapper } = setup(clubAccount(), { licenses: [trial(3)] });
    await openBell(wrapper);

    expect(wrapper.find('[data-notice^="license-ending"]').exists()).toBe(false);
  });

  it('abrir la explicación «i» del aviso no cierra la campanita; Escape cierra solo la explicación', async () => {
    const { wrapper } = setup({ ...clubAccount(), verifiedAt: null });
    await openBell(wrapper);

    await notice(wrapper, 'verify-account').get('button[aria-label="Por qué hay que verificar la cuenta"]').trigger('click');
    const help = document.body.querySelector<HTMLElement>('[data-popover]');
    expect(help?.textContent).toContain('Darse de alta no basta');

    help!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    help!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushPromises();
    expect(panel(wrapper).exists()).toBe(true);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await flushPromises();
    expect(document.body.querySelector('[data-popover]')).toBeNull();
    expect(panel(wrapper).exists()).toBe(true);
  });
});

describe('campanita: cada aviso lleva a donde está', () => {
  it('el de verificar la cuenta lleva a su ficha en «Avisos» y cierra la campanita; su botón no navega', async () => {
    vi.spyOn(api.auth, 'resendVerification').mockResolvedValue({ email: EMAIL });
    const { wrapper, router } = setup({ ...clubAccount(), verifiedAt: null });
    await openBell(wrapper);

    await resendButton(wrapper).trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.path).toBe('/');
    expect(panel(wrapper).exists()).toBe(true);

    await notice(wrapper, 'verify-account').get('a').trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe('/avisos?ver=verify-account');
    expect(panel(wrapper).exists()).toBe(false);
  });

  it('uno del servidor lleva a lo que avisa y queda leído; si no lleva a ninguna página, a él mismo en «Avisos»', async () => {
    storeSession({ token: fakeJwt({ email: EMAIL }), account: clubAccount() });
    const bell: ClubAlertsDto = { unread: 2, alerts: [serverAlert('con', '/mi-agenda/convocatorias'), serverAlert('sin')], stamp: 'dos' };
    vi.spyOn(api.alerts, 'mine').mockResolvedValue(bell);
    vi.spyOn(api.alerts, 'seen').mockResolvedValue({ ...bell, unread: 0 });
    const read = vi.spyOn(api.alerts, 'read').mockResolvedValue(bell);
    vi.spyOn(api.licensing, 'status').mockResolvedValue({ licenses: [] } as unknown as LicensingStatusDto);
    const page = { render: () => null };
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: page }, { path: '/avisos', name: 'alerts', component: page }, { path: '/:pathMatch(.*)*', component: page }] });
    const wrapper = mount(AlertBell, { global: { plugins: [router] }, attachTo: document.body });

    await bellButton(wrapper as unknown as Wrapper).trigger('click');
    await flushPromises();
    await wrapper.findAll('[role="dialog"] ul > li button').find((b) => b.text().includes('Convocatoria con'))!.trigger('click');
    await flushPromises();
    expect(read).toHaveBeenCalledWith('con');
    expect(router.currentRoute.value.fullPath).toBe('/mi-agenda/convocatorias');

    await bellButton(wrapper as unknown as Wrapper).trigger('click');
    await flushPromises();
    await wrapper.findAll('[role="dialog"] ul > li button').find((b) => b.text().includes('Convocatoria sin'))!.trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe('/avisos?ver=sin');
  });

  it('«Ver todos los avisos», al pie, lleva a la página «Avisos» también sin avisos', async () => {
    const { wrapper, router } = setup(clubAccount());
    await openBell(wrapper);
    expect(panel(wrapper).text()).toContain('No tienes avisos.');

    await panel(wrapper).get('a[href="/avisos"]').trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.path).toBe('/avisos');
    expect(panel(wrapper).exists()).toBe(false);
  });
});

describe('campanita: solo lo nuevo', () => {
  it('lo visto no vuelve a salir ni queda plegado en «Ver anteriores»: está en «Ver todos los avisos»', async () => {
    const { wrapper } = setup(clubAccount(), { alerts: ['a', 'b'] });
    await openBell(wrapper);
    expect(panel(wrapper).findAll('ul > li').map((li) => li.text())).toEqual([expect.stringContaining('Convocatoria a'), expect.stringContaining('Convocatoria b')]);

    // Cerrada: el servidor ya los tiene vistos y, al volver a abrir, no hay nada nuevo.
    vi.mocked(api.alerts.mine).mockResolvedValue(seenBellOf(['a', 'b']));
    await openBell(wrapper);
    await openBell(wrapper);
    expect(panel(wrapper).findAll('ul > li')).toHaveLength(0);
    expect(panel(wrapper).text()).toContain('No tienes avisos nuevos. Los de antes, en «Ver todos los avisos».');
    expect(panel(wrapper).text()).not.toContain('anteriores');
    expect(panel(wrapper).find('a[href="/avisos"]').exists()).toBe(true);
  });
});

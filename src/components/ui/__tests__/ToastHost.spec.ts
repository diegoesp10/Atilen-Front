import { enableAutoUnmount, mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ToastHost from '@/components/ui/ToastHost.vue';
import { TOAST_DURATION_MS, toast, toasts } from '@/composables/useToast';

enableAutoUnmount(afterEach);

function setup() {
  return mount(ToastHost, { global: { stubs: { teleport: true } } });
}

const items = (wrapper: ReturnType<typeof setup>) => wrapper.findAll('li');
// Con los relojes de mentira no vale flushPromises: unas cuantas vueltas de Vue bastan (la zona viva se vacía y se llena).
const settle = async () => {
  for (let i = 0; i < 5; i++) await nextTick();
};

describe('pila de avisos flotantes (ToastHost)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('enseña cada aviso con su título, su texto y el icono de su tipo, el más nuevo arriba', async () => {
    const wrapper = setup();
    toast.success('Abre el enlace del correo para verificar tu cuenta.', { title: 'Correo enviado a prueba@prueba.com' });
    toast.warning('Espera un par de minutos.');
    await settle();

    expect(items(wrapper)).toHaveLength(2);
    expect(items(wrapper)[0]!.attributes('data-kind')).toBe('warning');
    expect(items(wrapper)[0]!.find('[data-icon="triangle-exclamation"]').exists()).toBe(true);
    expect(items(wrapper)[1]!.text()).toContain('Correo enviado a prueba@prueba.com');
    expect(items(wrapper)[1]!.text()).toContain('Abre el enlace del correo para verificar tu cuenta.');
    expect(items(wrapper)[1]!.find('[data-icon="circle-check"]').exists()).toBe(true);
  });

  it('va arriba a la izquierda, bajo la cabecera, y a lo ancho en el móvil', () => {
    const host = setup().get('[data-testid="toast-host"]').element as HTMLElement;
    expect(host.className).toContain('top-[4.5rem]');
    expect(host.className).toContain('inset-x-2');
    expect(host.className).toContain('sm:left-6');
    expect(host.className).not.toMatch(/bottom-|right-/);
  });

  it('se va solo cuando acaba su tiempo', async () => {
    const wrapper = setup();
    toast.success('Guardado');
    await settle();

    vi.advanceTimersByTime(TOAST_DURATION_MS.success - 100);
    await settle();
    expect(items(wrapper)).toHaveLength(1);

    vi.advanceTimersByTime(200);
    await settle();
    expect(items(wrapper)).toHaveLength(0);
    expect(toasts).toHaveLength(0);
  });

  it('con el ratón encima no se va; al apartarlo, sigue con el tiempo que le quedaba', async () => {
    const wrapper = setup();
    toast.error('No se ha podido mandar');
    await settle();

    vi.advanceTimersByTime(TOAST_DURATION_MS.error - 1_000);
    await items(wrapper)[0]!.trigger('pointerenter');
    vi.advanceTimersByTime(60_000);
    await settle();
    expect(items(wrapper)).toHaveLength(1);

    await items(wrapper)[0]!.trigger('pointerleave');
    vi.advanceTimersByTime(900);
    await settle();
    expect(items(wrapper)).toHaveLength(1);
    vi.advanceTimersByTime(200);
    await settle();
    expect(items(wrapper)).toHaveLength(0);
  });

  it('con el foco del teclado dentro tampoco se va', async () => {
    const wrapper = setup();
    toast.info('Hecho');
    await settle();

    await items(wrapper)[0]!.trigger('focusin');
    vi.advanceTimersByTime(60_000);
    await settle();

    expect(items(wrapper)).toHaveLength(1);
  });

  it('la X lo cierra al momento; sin tiempo, solo se va así', async () => {
    const wrapper = setup();
    toast.info('Lee esto con calma', { durationMs: null });
    await settle();

    vi.advanceTimersByTime(60_000);
    await settle();
    expect(items(wrapper)).toHaveLength(1);

    await wrapper.get('button[aria-label="Cerrar el aviso"]').trigger('click');
    expect(items(wrapper)).toHaveLength(0);
  });

  it('lo anuncia al lector de pantalla: las confirmaciones con calma, los avisos y errores con urgencia', async () => {
    const wrapper = setup();
    // Se buscan cada vez: con <Teleport> de mentira, Vue puede pintar la zona de nuevo.
    const polite = () => wrapper.get('[aria-live="polite"]');
    const urgent = () => wrapper.get('[aria-live="assertive"]');
    expect(polite().text()).toBe('');
    expect(urgent().text()).toBe('');

    toast.success('Abre el enlace del correo.', { title: 'Correo enviado a prueba@prueba.com' });
    await settle();
    expect(polite().text()).toBe('Correo enviado a prueba@prueba.com. Abre el enlace del correo.');
    expect(urgent().text()).toBe('');

    toast.warning('Espera un par de minutos antes de pedir otro.');
    await settle();
    expect(urgent().text()).toBe('Espera un par de minutos antes de pedir otro.');
    expect(polite().text()).toBe('');
  });
});

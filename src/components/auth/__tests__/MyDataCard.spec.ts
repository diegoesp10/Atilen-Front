import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import MyDataCard from '@/components/auth/MyDataCard.vue';
import { myDataFileName } from '@/components/auth/myData';
import { clearToasts, toasts } from '@/composables/useToast';

afterEach(() => {
  clearToasts();
  vi.restoreAllMocks();
});

const button = (wrapper: ReturnType<typeof mount>) => wrapper.get('button.btn-secondary');

describe('tarjeta «Tus datos»', () => {
  it('descarga el ZIP con el nombre de la API y lo confirma con un aviso flotante', async () => {
    let deliver: (zip: Blob) => void = () => undefined;
    const exportMyData = vi.spyOn(api.auth, 'exportMyData').mockReturnValue(new Promise<Blob>((resolve) => (deliver = resolve)));
    const created = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mis-datos');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const wrapper = mount(MyDataCard);

    expect(button(wrapper).text()).toBe('Descargar mis datos');
    await button(wrapper).trigger('click');
    expect(button(wrapper).text()).toBe('Preparando la descarga…');
    expect(button(wrapper).attributes('disabled')).toBeDefined();
    deliver(new Blob(['PK'], { type: 'application/zip' }));
    await flushPromises();

    expect(exportMyData).toHaveBeenCalledOnce();
    expect(created).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    const fileName = myDataFileName(new Date());
    expect(toasts).toMatchObject([{ kind: 'success', title: `Descargado: ${fileName}` }]);
    expect(button(wrapper).text()).toBe('Descargar mis datos');
  });

  it('si se acaba de descargar, lo dice en ámbar con los minutos que faltan', async () => {
    const tooSoon = 'Acabas de descargar tus datos. Puedes volver a hacerlo dentro de 4 minutos.';
    vi.spyOn(api.auth, 'exportMyData').mockRejectedValue(new ApiError(409, { detail: tooSoon, code: 'privacy.export_too_soon' }));
    const wrapper = mount(MyDataCard);

    await button(wrapper).trigger('click');
    await flushPromises();

    expect(toasts).toMatchObject([{ kind: 'warning', message: tooSoon }]);
  });

  it('cualquier otro fallo, en rojo', async () => {
    vi.spyOn(api.auth, 'exportMyData').mockRejectedValue(new ApiError(500, { detail: 'Se ha producido un error inesperado.' }));
    const wrapper = mount(MyDataCard);

    await button(wrapper).trigger('click');
    await flushPromises();

    expect(toasts).toMatchObject([{ kind: 'error', title: 'No se han podido descargar tus datos' }]);
  });
});

describe('nombre de la descarga', () => {
  it('lleva la fecha de España, aunque en UTC aún sea el día anterior', () => {
    expect(myDataFileName(new Date('2026-12-31T23:30:00Z'))).toBe('atilen-mis-datos-2027-01-01.zip');
    expect(myDataFileName(new Date('2026-07-10T21:59:00Z'))).toBe('atilen-mis-datos-2026-07-10.zip');
  });
});

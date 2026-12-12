import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import LoadError from '@/components/ui/LoadError.vue';

describe('lo que no se ha podido cargar (LoadError)', () => {
  it('dice por qué, como aviso de error, y deja volver a intentarlo', async () => {
    const onRetry = vi.fn();
    const wrapper = mount(LoadError, { props: { message: 'Sin conexión con el servidor.', onRetry } });

    expect(wrapper.get('[role="alert"]').text()).toContain('Sin conexión con el servidor.');
    await wrapper.get('button').trigger('click');

    expect(wrapper.get('button').text()).toBe('Volver a intentarlo');
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('sin motivo dice lo justo y, si no hay cómo reintentar, no enseña el botón', () => {
    const wrapper = mount(LoadError);

    expect(wrapper.text()).toBe('Error: No se ha podido cargar.');
    expect(wrapper.find('button').exists()).toBe(false);
  });
});

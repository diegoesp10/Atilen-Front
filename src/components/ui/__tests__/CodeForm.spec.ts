import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import CodeForm from '@/components/ui/CodeForm.vue';

const mountForm = (props: { modelValue?: string; busy?: boolean; disabled?: boolean } = {}) =>
  mount(CodeForm, {
    props: { id: 'code', label: 'Código del pase', placeholder: 'ABCD', minlength: 4, maxlength: 12, modelValue: '', ...props },
    slots: { default: 'Buscar' },
  });

describe('CodeForm', () => {
  it('pasa a mayúsculas lo que se escribe', async () => {
    const wrapper = mountForm();

    await wrapper.get('input').setValue('abcd2345');

    expect(wrapper.emitted('update:modelValue')).toEqual([['ABCD2345']]);
  });

  it('no se puede mandar hasta que el código tiene las letras que hacen falta', async () => {
    const wrapper = mountForm({ modelValue: ' ABC ' });
    expect(wrapper.get('button').element.disabled).toBe(true);

    await wrapper.setProps({ modelValue: 'ABCD' });
    expect(wrapper.get('button').element.disabled).toBe(false);

    await wrapper.get('form').trigger('submit');
    expect(wrapper.emitted('submit')).toHaveLength(1);
  });

  it('mientras se comprueba, o si no toca, el botón espera', () => {
    expect(mountForm({ modelValue: 'ABCD', busy: true }).get('button').element.disabled).toBe(true);

    const disabled = mountForm({ modelValue: 'ABCD', disabled: true });
    expect(disabled.get('button').element.disabled).toBe(true);
    expect(disabled.get('input').element.disabled).toBe(true);
  });
});

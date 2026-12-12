import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import EmailText from '@/components/ui/EmailText.vue';

describe('EmailText', () => {
  it('deja el correo entero y puede bajar de línea tras la arroba y tras cada punto', () => {
    const email = 'secretaria.general@vallobin.es';
    const wrapper = mount(EmailText, { props: { email } });

    expect(wrapper.text()).toBe(email);
    expect(wrapper.html().replace(/<!--.*?-->|\s/g, '')).toContain('secretaria.<wbr>general@<wbr>vallobin.<wbr>es');
  });

  it('no pierde nada de lo que no es un correo', () => {
    expect(mount(EmailText, { props: { email: 'a..b@' } }).text()).toBe('a..b@');
    expect(mount(EmailText, { props: { email: '' } }).text()).toBe('');
  });
});

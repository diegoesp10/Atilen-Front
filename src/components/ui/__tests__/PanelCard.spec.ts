import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import PanelCard from '@/components/ui/PanelCard.vue';
import { expandPanelOf } from '@/composables/usePanelCollapse';

enableAutoUnmount(afterEach);

const mountCard = (props: Record<string, unknown> = {}) =>
  mount(PanelCard, {
    attachTo: document.body,
    props: { title: 'Licencia del club', ...props },
    slots: { default: '<p id="dentro">Contenido</p><button type="button">Algo</button>', aside: '<span>Activa</span>', collapsed: '<span>4/10 técnicos</span>' },
  });

const toggle = (wrapper: ReturnType<typeof mountCard>) => wrapper.get('h2 button');
const region = (wrapper: ReturnType<typeof mountCard>) => wrapper.get('[data-open]');

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '';
});

describe('tarjeta de panel plegable', () => {
  it('sin clave es la tarjeta de siempre: título sin botón y el contenido a la vista', () => {
    const wrapper = mountCard();

    expect(wrapper.find('h2 button').exists()).toBe(false);
    expect(wrapper.get('h2').text()).toBe('Licencia del club');
    expect(wrapper.text()).toContain('Contenido');
    expect(wrapper.find('[data-open]').exists()).toBe(false);
  });

  it('con clave, el título es un botón que la pliega y la despliega, y lo de la derecha sigue a la vista', async () => {
    const wrapper = mountCard({ collapseKey: 'club.license' });
    const button = toggle(wrapper);

    expect(button.text()).toBe('Licencia del club');
    expect(button.attributes('aria-expanded')).toBe('true');
    expect(button.attributes('aria-controls')).toBe(region(wrapper).attributes('id'));
    expect(wrapper.text()).not.toContain('4/10 técnicos');

    await button.trigger('click');

    expect(button.attributes('aria-expanded')).toBe('false');
    expect(region(wrapper).attributes('data-open')).toBe('false');
    // Plegado queda inerte: ni foco ni lector de pantalla. El estado y el resumen se siguen viendo.
    expect(region(wrapper).find('[inert]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Activa');
    expect(wrapper.text()).toContain('4/10 técnicos');
    expect(localStorage.getItem('tt.panel.club.license')).toBe('0');

    await button.trigger('click');
    expect(button.attributes('aria-expanded')).toBe('true');
    expect(region(wrapper).find('[inert]').exists()).toBe(false);
    expect(localStorage.getItem('tt.panel.club.license')).toBeNull();
  });

  it('recuerda en este navegador que estaba plegada, cada tarjeta por su clave', () => {
    localStorage.setItem('tt.panel.club.license', '0');

    expect(toggle(mountCard({ collapseKey: 'club.license' })).attributes('aria-expanded')).toBe('false');
    expect(toggle(mountCard({ collapseKey: 'club.teams' })).attributes('aria-expanded')).toBe('true');
  });

  it('se abre sola cuando algo de fuera lleva a lo de dentro (expandPanelOf)', async () => {
    localStorage.setItem('tt.panel.club.license', '0');
    const wrapper = mountCard({ collapseKey: 'club.license' });

    expandPanelOf(document.getElementById('dentro'));
    await flushPromises();

    expect(toggle(wrapper).attributes('aria-expanded')).toBe('true');
    expect(localStorage.getItem('tt.panel.club.license')).toBeNull();
  });

  it('se abre sola si la dirección apunta a algo de dentro', async () => {
    localStorage.setItem('tt.panel.club.license', '0');
    window.location.hash = '#dentro';

    const wrapper = mountCard({ collapseKey: 'club.license' });
    await flushPromises();

    expect(toggle(wrapper).attributes('aria-expanded')).toBe('true');
  });
});

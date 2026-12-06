import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { defineComponent } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AccountMenu from '@/components/layout/account/AccountMenu.vue';
import AccountMenuPanel from '@/components/layout/account/AccountMenuPanel.vue';
import type { AccountMenuEntry } from '@/components/layout/account/types';
import { useSettingsStore } from '@/stores/settings';

const Page = defineComponent({ render: () => null });

async function render(entries: AccountMenuEntry[] = [{ label: 'Mi perfil', to: { name: 'my-profile' } }, { label: 'Configuración', to: { name: 'settings' } }]) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: Page },
      { path: '/mi-perfil', name: 'my-profile', component: Page },
      { path: '/configuracion', name: 'settings', component: Page },
    ],
  });
  await router.push('/');
  const wrapper = mount(AccountMenu, {
    props: { label: 'Tu cuenta · Marcos Díaz · Jugador', heading: 'marcos@vallobin.es', detail: 'Marcos Díaz · Jugador', entries },
    slots: { default: '<i data-icon="circle-user" />' },
    global: { plugins: [router] },
    attachTo: document.body,
  });
  return { wrapper, router };
}

// Un clic de ratón; el de teclado (Enter o espacio) llega con detail 0, que es el que deja trigger('click') sin más.
const mouseClick = { detail: 1 };

afterEach(() => {
  document.body.innerHTML = '';
});

describe('menú de la cuenta de la cabecera', () => {
  it('arriba el email y quién es; debajo, sus opciones, Apariencia, Idioma y «Cerrar sesión»', async () => {
    const { wrapper } = await render();
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    await wrapper.get('button[aria-haspopup="menu"]').trigger('click', mouseClick);

    const menu = wrapper.get('[role="menu"]');
    expect(menu.attributes('aria-label')).toBe('marcos@vallobin.es');
    expect(menu.text()).toContain('Marcos Díaz · Jugador');
    expect(wrapper.findAll('[data-menu-item]').map((i) => i.text())).toEqual(['Mi perfil', 'Configuración', 'Apariencia', 'Idioma', 'Cerrar sesión']);
    expect(wrapper.get('button[aria-haspopup="menu"]').attributes('aria-expanded')).toBe('true');
  });

  it('«Apariencia» despliega los tres temas con el elegido marcado; elegir otro lo aplica sin cerrar el menú', async () => {
    const { wrapper } = await render();
    await wrapper.get('button[aria-haspopup="menu"]').trigger('click', mouseClick);

    const appearance = wrapper.findAll('[role="menuitem"]').find((i) => i.text() === 'Apariencia')!;
    await appearance.trigger('click', mouseClick);

    const themes = wrapper.get('[role="menu"][aria-label="Apariencia"]').findAll('[role="menuitemradio"]');
    expect(themes.map((t) => t.text())).toEqual(['Claro', 'Oscuro', 'Como el sistema']);
    expect(themes.map((t) => t.attributes('aria-checked'))).toEqual(['false', 'true', 'false']);

    await themes[0]!.trigger('click');

    expect(useSettingsStore().theme).toBe('light');
    expect(themes.map((t) => t.attributes('aria-checked'))).toEqual(['true', 'false', 'false']);
    expect(wrapper.find('[role="menu"][aria-label="Apariencia"]').exists()).toBe(true);
  });

  it('«Idioma» de momento solo ofrece el español, marcado', async () => {
    const { wrapper } = await render();
    await wrapper.get('button[aria-haspopup="menu"]').trigger('click', mouseClick);
    // Al pasar el ratón por la fila (mouseenter no sube: se escucha en la fila entera, con su lista al lado).
    const row = wrapper.findAll('[role="menuitem"]').find((i) => i.text() === 'Idioma')!.element.parentElement!;
    row.dispatchEvent(new MouseEvent('mouseenter'));
    await flushPromises();

    const languages = wrapper.get('[role="menu"][aria-label="Idioma"]').findAll('[role="menuitemradio"]');
    expect(languages.map((l) => [l.text(), l.attributes('aria-checked')])).toEqual([['Español', 'true']]);
  });

  it('una opción lleva a su página y cierra; «Cerrar sesión» lo pide a la cabecera', async () => {
    const { wrapper, router } = await render();
    await wrapper.get('button[aria-haspopup="menu"]').trigger('click', mouseClick);

    await wrapper.findAll('a[role="menuitem"]').find((i) => i.text() === 'Configuración')!.trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('settings');
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    await wrapper.get('button[aria-haspopup="menu"]').trigger('click', mouseClick);
    await wrapper.findAll('[role="menuitem"]').find((i) => i.text() === 'Cerrar sesión')!.trigger('click');
    expect(wrapper.emitted('logout')).toHaveLength(1);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
  });

  it('una acción (Actualizar, del administrador) se hace y cierra el menú', async () => {
    const refresh = vi.fn();
    const { wrapper } = await render([{ label: 'Actualizar', action: refresh }, { label: 'Configuración', to: { name: 'settings' } }]);
    await wrapper.get('button[aria-haspopup="menu"]').trigger('click', mouseClick);

    await wrapper.findAll('button[role="menuitem"]').find((i) => i.text() === 'Actualizar')!.trigger('click');

    expect(refresh).toHaveBeenCalledOnce();
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
  });

  it('con el teclado: abre en la primera opción, las flechas recorren el menú y el submenú, y Escape vuelve al botón', async () => {
    const { wrapper } = await render();
    const trigger = wrapper.get('button[aria-haspopup="menu"]');

    await trigger.trigger('click');
    await flushPromises();
    expect(document.activeElement?.textContent?.trim()).toBe('Mi perfil');

    await wrapper.get('[role="menu"]').trigger('keydown', { key: 'ArrowUp' });
    expect(document.activeElement?.textContent?.trim()).toBe('Cerrar sesión');

    const appearance = wrapper.findAll('[role="menuitem"]').find((i) => i.text() === 'Apariencia')!;
    (appearance.element as HTMLElement).focus();
    await appearance.trigger('keydown', { key: 'ArrowRight' });
    await flushPromises();
    expect(document.activeElement?.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement?.textContent?.trim()).toBe('Oscuro');

    await wrapper.get('[role="menu"][aria-label="Apariencia"]').trigger('keydown', { key: 'Escape' });
    expect(wrapper.find('[role="menu"][aria-label="Apariencia"]').exists()).toBe(false);
    expect(document.activeElement).toBe(appearance.element);
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);

    await appearance.trigger('keydown', { key: 'Escape' });
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(document.activeElement).toBe(trigger.element);
  });
});

describe('menú de la cuenta dentro del menú ☰', () => {
  it('las mismas opciones, sin papel de menú, con Apariencia abriéndose debajo y el tema elegido a la vista', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: Page }, { path: '/configuracion', name: 'settings', component: Page }] });
    const wrapper = mount(AccountMenuPanel, {
      props: { inline: true, heading: 'marcos@vallobin.es', entries: [{ label: 'Configuración', to: { name: 'settings' } }] },
      global: { plugins: [router] },
    });

    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    const appearance = wrapper.findAll('button').find((b) => b.text().startsWith('Apariencia'))!;
    expect(appearance.text()).toContain('Oscuro');

    await appearance.trigger('click');
    const radios = wrapper.get('[role="radiogroup"][aria-label="Apariencia"]').findAll('[role="radio"]');
    expect(radios.map((r) => r.text())).toEqual(['Claro', 'Oscuro', 'Como el sistema']);
    await radios[2]!.trigger('click');
    expect(useSettingsStore().theme).toBe('system');

    await appearance.trigger('click');
    expect(wrapper.find('[role="radiogroup"]').exists()).toBe(false);
  });
});

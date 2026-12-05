import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { defineComponent } from 'vue';
import { describe, expect, it } from 'vitest';
import AdminAccountMenu from '@/components/layout/AdminAccountMenu.vue';
import { useAdminSessionStore } from '@/stores/adminSession';

const Page = defineComponent({ render: () => null });

async function render(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/jobs', name: 'jobs', component: Page },
      { path: '/ajustes', name: 'settings', component: Page },
      { path: '/equipos', name: 'teams', component: Page },
    ],
  });
  await router.push(path);
  const admin = useAdminSessionStore();
  admin.start({ token: 't', userName: 'diego', expiresAt: '2099-01-01T00:00:00Z' });
  const wrapper = mount(AdminAccountMenu, { global: { plugins: [router] }, attachTo: document.body });
  return { wrapper, admin, router };
}

describe('menú «Administrador» de la cabecera', () => {
  it('dice «Administrador», sin el nombre, y al pulsarlo despliega Actualizar, Ajustes y Cerrar sesión', async () => {
    const { wrapper } = await render('/jobs');

    expect(wrapper.text()).toContain('Administrador');
    expect(wrapper.text()).not.toContain('diego');
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    await wrapper.get('button[aria-haspopup="menu"]').trigger('click');
    const items = wrapper.findAll('[role="menuitem"]').map((i) => i.text());
    expect(items).toEqual(['Actualizar', 'Ajustes', 'Cerrar sesión']);
    expect(wrapper.get('button[aria-haspopup="menu"]').attributes('aria-expanded')).toBe('true');
  });

  it('«Actualizar» pide a la administración que vuelva a cargar y cierra el menú', async () => {
    const { wrapper, admin } = await render('/jobs');

    await wrapper.get('button[aria-haspopup="menu"]').trigger('click');
    await wrapper.findAll('[role="menuitem"]')[0]!.trigger('click');

    expect(admin.refreshRequests).toBe(1);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
  });

  it('fuera de la administración no hay nada que actualizar', async () => {
    const { wrapper } = await render('/equipos');

    await wrapper.get('button[aria-haspopup="menu"]').trigger('click');
    expect(wrapper.findAll('[role="menuitem"]').map((i) => i.text())).toEqual(['Ajustes', 'Cerrar sesión']);
  });

  it('«Ajustes» lleva a los ajustes y «Cerrar sesión» lo pide a la cabecera', async () => {
    const { wrapper, router } = await render('/jobs');

    await wrapper.get('button[aria-haspopup="menu"]').trigger('click');
    await wrapper.get('a[role="menuitem"]').trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('settings');
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    await wrapper.get('button[aria-haspopup="menu"]').trigger('click');
    const logout = wrapper.findAll('[role="menuitem"]').find((i) => i.text() === 'Cerrar sesión')!;
    await logout.trigger('click');
    expect(wrapper.emitted('logout')).toHaveLength(1);
  });

  it('Escape lo cierra', async () => {
    const { wrapper } = await render('/jobs');

    await wrapper.get('button[aria-haspopup="menu"]').trigger('click');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flushPromises();
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
  });
});

import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { useAdminSessionStore } from '@/stores/adminSession';
import { useAuthStore } from '@/stores/auth';
import { useCompareSelectionStore } from '@/stores/compareSelection';
import { useLoadingStore } from '@/stores/loading';
import { useSearchStore } from '@/stores/search';
import { useSettingsStore } from '@/stores/settings';
import { authResponse, storeSession } from '@/test/factories';

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('barra de carga', () => {
  it('enseña la última tarea que empezó y se apaga cuando acaban todas', () => {
    const loading = useLoadingStore();

    const first = loading.start('Cargando la plantilla');
    const second = loading.start('Guardando el acta');
    expect(loading.current).toBe('Guardando el acta');
    expect(loading.pending).toBe(2);

    loading.finish(second);
    expect(loading.current).toBe('Cargando la plantilla');
    loading.finish(first);
    expect(loading.active).toBe(false);
    expect(loading.current).toBeNull();
  });

  it('una navegación también cuenta', () => {
    const loading = useLoadingStore();

    loading.navigating = true;

    expect(loading.active).toBe(true);
    expect(loading.current).toBe('Abriendo la página');
  });

  it('una respuesta espera a que el indicador de la página lleve el mínimo a la vista, y solo si llegó a pintarse', () => {
    const loading = useLoadingStore();

    const placeholder = loading.addPlaceholder();
    expect(loading.placeholderCount).toBe(1);
    // Aún sin pintar (la respuesta llega en el mismo fotograma): nada que esperar.
    expect(loading.holdMs(1_000)).toBe(0);

    loading.placeholderPainted(placeholder, 1_000);
    expect(loading.holdMs(1_100)).toBe(400);
    expect(loading.holdMs(1_600)).toBe(0);

    // Con dos, manda el último que se pintó.
    const other = loading.addPlaceholder();
    loading.placeholderPainted(other, 1_300);
    expect(loading.holdMs(1_400)).toBe(400);

    loading.removePlaceholder(placeholder);
    loading.removePlaceholder(other);
    expect(loading.placeholderCount).toBe(0);
    expect(loading.holdMs(1_400)).toBe(0);
  });
});

describe('buscador', () => {
  it('recuerda las últimas búsquedas sin repetir (ni por mayúsculas) y como mucho 6', () => {
    const search = useSearchStore();

    for (const q of ['Vallobín', 'Nalón', 'x', '  vallobín ', 'Caudal', 'Lealtad', 'Covadonga', 'Llanes', 'Siero']) search.remember(q);

    expect(search.recent).toEqual(['Siero', 'Llanes', 'Covadonga', 'Lealtad', 'Caudal', 'vallobín']);
    expect(JSON.parse(localStorage.getItem('tt.search-recent')!)).toEqual(search.recent);
  });

  it('las recuerda entre visitas y las olvida al pedirlo', () => {
    localStorage.setItem('tt.search-recent', JSON.stringify(['Nalón', 3, 'Caudal']));
    const search = useSearchStore();
    expect(search.recent).toEqual(['Nalón', 'Caudal']);

    search.forget();

    expect(search.recent).toEqual([]);
    expect(localStorage.getItem('tt.search-recent')).toBeNull();
  });

  it('se abre con el texto con el que empieza', () => {
    const search = useSearchStore();

    search.show('Real');
    expect(search.open).toBe(true);
    expect(search.initialQuery).toBe('Real');
    search.hide();
    expect(search.open).toBe(false);
  });
});

describe('ajustes de la interfaz', () => {
  it('por defecto, tema oscuro y tu club primero', () => {
    const settings = useSettingsStore();

    expect(settings.theme).toBe('dark');
    expect(settings.isDark).toBe(true);
    expect(settings.myClubFirst).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('cambiar el tema lo guarda y lo aplica a la página', async () => {
    const settings = useSettingsStore();

    settings.setTheme('light');
    await nextTick();

    expect(localStorage.getItem('tt.theme')).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('el sol o la luna de la cabecera pasan al tema contrario del que se ve, también desde «Como el sistema»', async () => {
    const settings = useSettingsStore();

    settings.toggleTheme();
    await nextTick();
    expect(settings.theme).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');

    settings.toggleTheme();
    expect(settings.theme).toBe('dark');

    settings.setTheme('system');
    const shown = settings.resolvedTheme;
    settings.toggleTheme();
    expect(settings.theme).toBe(shown === 'dark' ? 'light' : 'dark');
    expect(localStorage.getItem('tt.theme')).toBe(settings.theme);
  });

  it('un valor guardado que no vale se ignora', () => {
    localStorage.setItem('tt.theme', 'azul');
    localStorage.setItem('tt.my-club-first', 'false');

    const settings = useSettingsStore();

    expect(settings.theme).toBe('dark');
    expect(settings.myClubFirst).toBe(false);
  });
});

describe('sesión del administrador', () => {
  const future = () => new Date(Date.now() + 3_600_000).toISOString();

  it('al entrar cierra la cuenta abierta y dura lo que la pestaña', () => {
    storeSession();
    vi.spyOn(api.auth, 'logout').mockResolvedValue(undefined);
    const auth = useAuthStore();
    const admin = useAdminSessionStore();

    admin.start({ token: 'admin-token', userName: 'diego', expiresAt: future() });

    expect(auth.isAuthenticated).toBe(false);
    expect(admin.isActive).toBe(true);
    expect(JSON.parse(sessionStorage.getItem('tt.admin-session')!).token).toBe('admin-token');
    expect(localStorage.getItem('tt.active-session')).toMatch(/^admin:/);
  });

  it('una sesión guardada ya caducada no se recupera', () => {
    sessionStorage.setItem('tt.admin-session', JSON.stringify({ token: 't', userName: 'diego', expiresAt: '2020-01-01T00:00:00Z' }));

    expect(useAdminSessionStore().isActive).toBe(false);
  });

  it('se deja de usar medio minuto antes de caducar', () => {
    const admin = useAdminSessionStore();
    admin.session = { token: 't', userName: 'diego', expiresAt: new Date(Date.now() + 20_000).toISOString() };

    expect(admin.isExpired()).toBe(true);
    admin.end();
    expect(admin.isActive).toBe(false);
    expect(sessionStorage.getItem('tt.admin-session')).toBeNull();
  });
});

describe('selección del comparador', () => {
  it('se guarda por plantilla y se olvida al cambiar de sesión', async () => {
    vi.spyOn(api.auth, 'login').mockResolvedValue(authResponse());
    const selection = useCompareSelectionStore();

    selection.set('squad-1', ['p1', 'p2']);
    expect(selection.get('squad-1')).toEqual(['p1', 'p2']);
    expect(selection.get('squad-2')).toEqual([]);

    await useAuthStore().login({ email: 'a@b.es', password: 'x' });
    await nextTick();

    expect(selection.get('squad-1')).toEqual([]);
  });
});

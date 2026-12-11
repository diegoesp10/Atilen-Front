import { flushPromises, mount } from '@vue/test-utils';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AuditLogPanel from '@/components/admin/AuditLogPanel.vue';
import { auditTone, groupedActions, pageCount } from '@/components/admin/audit';
import { adminApi } from '@/api/admin';
import { ApiError } from '@/api/http';
import type { AuditEntryDto, AuditLogDto } from '@/types/api';

vi.mock('@/api/admin', () => ({ adminApi: { auditLog: vi.fn() } }));

const entry = (over: Partial<AuditEntryDto> = {}): AuditEntryDto => ({
  id: 1,
  occurredAt: '2026-12-10T09:30:00Z',
  action: 'PassGiven',
  actionLabel: 'Pase dado',
  actorKind: 'Coach',
  actorKindLabel: 'Técnico',
  actorName: 'Ana López',
  clubId: 'club-1',
  clubName: 'CD Vallobín',
  summary: 'CD Vallobín - Real Titánico (06-12-2026) · acta interna, gratis, para Pelayo',
  detail: 'Pase 7f3a, plantilla 91c2',
  ...over,
});

const page = (over: Partial<AuditLogDto> = {}): AuditLogDto => ({
  entries: [entry()],
  total: 1,
  page: 1,
  pageSize: 50,
  actions: [
    { value: 'AdminChange', label: 'Cambio en la administración', group: 'Administración' },
    { value: 'PassGiven', label: 'Pase dado', group: 'Pases y cobros' },
  ],
  clubs: [{ id: 'club-1', name: 'CD Vallobín' }],
  ...over,
});

async function open(value: AuditLogDto = page()) {
  vi.mocked(adminApi.auditLog).mockResolvedValue(value);
  const wrapper = mount(AuditLogPanel, { props: { token: 't' } });
  await flushPromises();
  return wrapper;
}

const lastFilters = () => vi.mocked(adminApi.auditLog).mock.calls.at(-1)![1];
const actionSelect = (wrapper: Awaited<ReturnType<typeof open>>) =>
  wrapper.findAllComponents(SearchSelect).find((select) => select.props('id') === 'audit-action')!;

describe('pestaña «Registro de actividad» de la administración', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.useRealTimers());

  it('enseña qué pasó, quién lo hizo, en qué club y el detalle técnico', async () => {
    const wrapper = await open();

    expect(lastFilters()).toEqual({ from: null, to: null, action: null, actorKind: null, clubId: null, q: null, page: 1, pageSize: 50 });
    expect(wrapper.text()).toContain('Pase dado');
    expect(wrapper.text()).toContain('para Pelayo');
    expect(wrapper.text()).toContain('Ana López · técnico · CD Vallobín');
    expect(wrapper.text()).toContain('Pase 7f3a, plantilla 91c2');
    expect(wrapper.text()).toContain('1 entrada');
    // Las acciones van agrupadas como las da la API.
    const groups = actionSelect(wrapper).props('options').map((o) => o.group);
    expect([...new Set(groups)]).toEqual(['Administración', 'Pases y cobros']);
  });

  it('un club que actúa no se repite y el administrador no dice su tipo', async () => {
    const wrapper = await open(
      page({
        entries: [
          entry({ id: 2, actorKind: 'Club', actorKindLabel: 'Club', actorName: 'CD Vallobín' }),
          entry({ id: 3, action: 'AdminChange', actionLabel: 'Cambio en la administración', actorKind: 'Admin', actorKindLabel: 'Administración', actorName: 'Administración', clubId: null, clubName: null }),
        ],
        total: 2,
      }),
    );

    const meta = wrapper.findAll('li').map((li) => li.findAll('p')[1].text());
    expect(meta).toEqual(['CD Vallobín · club', 'Administración']);
  });

  it('cada filtro vuelve a buscar en el servidor desde la primera página y el texto, al dejar de escribir', async () => {
    vi.useFakeTimers();
    const wrapper = await open(page({ total: 120 }));
    expect(wrapper.text()).toContain('Página 1 de 3');

    await wrapper.findAll('button').find((b) => b.text().includes('Más antiguas'))!.trigger('click');
    await flushPromises();
    expect(lastFilters().page).toBe(2);

    actionSelect(wrapper).vm.$emit('update:modelValue', 'PassGiven');
    await flushPromises();
    expect(lastFilters()).toMatchObject({ action: 'PassGiven', page: 1 });

    await wrapper.get('input[type="search"]').setValue('  Pelayo ');
    const calls = vi.mocked(adminApi.auditLog).mock.calls.length;
    await vi.advanceTimersByTimeAsync(299);
    expect(vi.mocked(adminApi.auditLog).mock.calls.length).toBe(calls);
    await vi.advanceTimersByTimeAsync(1);
    await flushPromises();
    expect(lastFilters()).toMatchObject({ q: 'Pelayo', action: 'PassGiven', page: 1 });
  });

  it('sin nada que enseñar lo dice, y con la sesión caducada avisa', async () => {
    const empty = await open(page({ entries: [], total: 0 }));
    expect(empty.text()).toContain('Todavía no ha pasado nada que se anote.');

    vi.mocked(adminApi.auditLog).mockRejectedValue(new ApiError(401, { title: 'Sin sesión' }));
    const expired = mount(AuditLogPanel, { props: { token: 't' } });
    await flushPromises();
    expect(expired.emitted('unauthorized')).toHaveLength(1);
  });

  it('los colores, los grupos y las páginas salen de funciones sin estado', () => {
    expect([auditTone('AdminSignInFailed'), auditTone('LicensePaid'), auditTone('PassGiven'), auditTone('PasswordChanged'), auditTone('PasskeyAdded'), auditTone('AdminChange')])
      .toEqual(['red', 'green', 'amber', 'blue', 'blue', 'slate']);
    expect(groupedActions(page().actions).map((g) => [g.label, g.options.length])).toEqual([['Administración', 1], ['Pases y cobros', 1]]);
    expect([pageCount(0, 50), pageCount(50, 50), pageCount(51, 50)]).toEqual([1, 1, 2]);
  });
});

import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, ref, type Component } from 'vue';
import FitTable from '@/components/ui/FitTable.vue';
import type { FitColumn } from '@/components/ui/table';
import { useSort } from '@/composables/useSort';

interface Payment {
  id: string;
  club: string;
  cents: number;
  paidAt: string;
}

const payments: Payment[] = [
  { id: 'a', club: 'Vallobín', cents: 900, paidAt: '2026-12-01' },
  { id: 'b', club: 'Avilés', cents: 1_900, paidAt: '2026-11-01' },
];
type SortKey = 'club' | 'cents' | 'paidAt';
const columns: FitColumn<SortKey, 'actions'>[] = [
  { key: 'club', label: 'Club', kind: 'text', bare: true },
  { key: 'cents', label: 'Total', name: 'Total cobrado', align: 'right' },
  { key: 'paidAt', label: 'Fecha', kind: 'date' },
  { key: 'actions', label: 'Acciones', fixed: true, hidden: true, bare: true },
];

// Como la usa una página: el orden es suyo (su useSort) y cada celda, un slot con la clave de su columna. Una función de
// pintado no infiere los genéricos de la tabla: por eso, Component.
type Cell = { row: Payment };
const Page = defineComponent(() => {
  const sort = useSort<Payment, SortKey>(ref(payments), { club: (p) => p.club, cents: (p) => p.cents, paidAt: (p) => p.paidAt }, 'cents', { ascendingFirst: ['club'] });
  const props = {
    columns,
    sort,
    rowKey: (p: Payment) => p.id,
    rowClass: (p: Payment) => (p.cents > 1_000 ? 'alto' : ''),
    label: 'Columna por la que se ordenan los pagos',
  };
  return () => h(FitTable as unknown as Component, props, {
    club: ({ row }: Cell) => row.club,
    cents: ({ row }: Cell) => row.cents,
    paidAt: ({ row }: Cell) => row.paidAt,
    actions: ({ row }: Cell) => h('button', { type: 'button' }, `Ver ${row.id}`),
  });
});

const clubs = (page: ReturnType<typeof mount>) => page.findAll('tbody tr').map((row) => row.find('td').text());

describe('tabla que cabe siempre', () => {
  it('pinta una cabecera y un rótulo por columna, y cada celda con su slot', () => {
    const page = mount(Page);
    expect(page.findAll('th').map((th) => th.text())).toEqual(['Club', 'Total', 'Fecha', 'Acciones']);
    const [first] = page.findAll('tbody tr');
    // El rótulo usa el nombre largo si lo hay; lo que se explica solo (`bare`) no lo lleva.
    expect(first.findAll('td').map((td) => td.text())).toEqual(['Avilés', 'Total cobrado: 1900', 'Fecha: 2026-11-01', 'Ver b']);
    expect(first.classes()).toContain('alto');
  });

  it('la cabecera de una columna sin orden solo la oye el lector de pantalla y no se pulsa', () => {
    const actions = mount(Page).findAll('th').at(-1)!;
    expect(actions.find('button').exists()).toBe(false);
    expect(actions.find('.sr-only').text()).toBe('Acciones');
  });

  it('se ordena con la cabecera y con «Ordenar por», que es el mismo orden', async () => {
    const page = mount(Page);
    expect(clubs(page)).toEqual(['Avilés', 'Vallobín']);

    await page.findAll('th')[2].find('button').trigger('click');
    expect(clubs(page)).toEqual(['Vallobín', 'Avilés']);
    const picker = page.get('[aria-label="Columna por la que se ordenan los pagos"]');
    expect(picker.text()).toBe('Fecha');

    await page.get('[aria-label="Más recientes primero: darle la vuelta al orden"]').trigger('click');
    expect(clubs(page)).toEqual(['Avilés', 'Vallobín']);
  });
});

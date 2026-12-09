import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { confirmDialog } from '@/composables/useConfirm';
import { formatDate, formatPrice } from '@/utils/format';
import { catalog, license, teamSpace } from '../subscription/__tests__/fixtures';
import { addTeamBlocked, confirmAddTeam, confirmRemoveTeam } from '../teamBilling';

vi.mock('@/composables/useConfirm', () => ({ confirmDialog: vi.fn().mockResolvedValue(true) }));

const asked = () => vi.mocked(confirmDialog).mock.calls.at(-1)![0];
const renewing = { status: 'Active', contracted: true, autoRenew: true, interval: 'Monthly', renewsOn: '2027-01-09' } as const;

describe('vincular o quitar un equipo del club', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-24T10:00:00Z'));
    vi.mocked(confirmDialog).mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it('con un periodo pagado dice lo que se cobra hoy y lo que se pagará desde la renovación', async () => {
    await confirmAddTeam(license({ ...renewing, paidUntil: '2027-01-08', billedTeams: 2 }), catalog, 'CD Vallobín C');

    const { title, message } = asked();
    expect(title).toBe('Añadir CD Vallobín C');
    expect(message).toContain(`entra desde ya (${formatPrice(200)}/mes)`);
    expect(message).toContain(`Hoy se cobran unos ${formatPrice(Math.round((200 * 16) / 31))} con el método de pago guardado`);
    expect(message).toContain(`desde la renovación pagarás ${formatPrice(4900 + 3 * 200)}/mes`);
  });

  it('en la prueba contratada entra en el primer cobro, sin cobrar hoy', async () => {
    await confirmAddTeam(license({ ...renewing, billedTeams: 2 }), catalog, 'CD Vallobín C');

    expect(asked().message).toContain(`sin cobro hasta que acabe la prueba: el primer cobro, el ${formatDate('2027-01-09')}, será de ${formatPrice(4900 + 3 * 200)}/mes`);
  });

  it('sin contratar solo avisa de que cada equipo más del que lleva la licencia se paga aparte', async () => {
    await confirmAddTeam(license(), catalog, 'CD Vallobín C');

    expect(asked().message).toContain('Cada equipo más del que lleva la licencia se paga aparte');
    expect(asked().message).toContain('durante la prueba no se cobra nada');
  });

  it('con la renovación cancelada no deja añadir equipos', () => {
    expect(addTeamBlocked(license({ contracted: true, autoRenew: false, status: 'Active' }))).toMatch(/reactiva la renovación/);
    expect(addTeamBlocked(license({ ...renewing }))).toBeNull();
    expect(addTeamBlocked(license())).toBeNull();
  });

  it('al quitarlo sigue pagado hasta la renovación y deja de pagarse con sus ampliaciones', async () => {
    const l = license({
      ...renewing, paidUntil: '2027-01-08', billedTeams: 2,
      storage: { ...license().storage, packs: 1, teams: [teamSpace('a', 'CD Vallobín', 10e9), teamSpace('b', 'CD Vallobín B', 60e9, 1)] },
    });
    await confirmRemoveTeam(l, catalog, 'b', 'CD Vallobín B');

    const { message, danger } = asked();
    expect(danger).toBe(true);
    expect(message).toContain(`Ya está pagado hasta la renovación del ${formatDate('2027-01-09')}`);
    expect(message).toContain('deja de pagarse, con su ampliación de espacio,');
    expect(message).toContain(`pagarás ${formatPrice(4900 + 200)}/mes`);
  });
});

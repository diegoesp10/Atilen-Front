import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { catalog, license, teamSpace } from '@/components/licensing/subscription/__tests__/fixtures';
import router from '@/router';
import { clubAccount, coachAccount, storeSession } from '@/test/factories';
import type { CoachSubscriptionDto, MySubscriptionDto } from '@/types/subscription';
import { formatPrice } from '@/utils/format';
import MySubscriptionView from '@/views/subscription/MySubscriptionView.vue';

// «Mi suscripción» (09-12-2026): el club ve todo lo que conlleva su licencia; el técnico, solo lo que le toca a él.

const clubSubscription = (): MySubscriptionDto => ({
  holder: 'Club',
  catalog,
  club: {
    license: license({
      status: 'Active', contracted: true, interval: 'Yearly', autoRenew: true, staffSeats: 3, staffLimit: 3, staffInUse: 2,
      paidUntil: '2027-08-01', validUntil: '2027-08-01', daysLeft: 235, renewsOn: '2027-08-01', renewalPriceCents: 76000,
    }),
    seats: [
      { appointmentId: 's1', teamId: 'a', teamName: 'CD Vallobín', coachName: 'Abel Pablo', coachId: 'c1', role: 'HeadCoach', status: 'Active', validFrom: '2026-08-01', validUntil: '2027-06-30' },
      { appointmentId: 's2', teamId: 'b', teamName: 'CD Vallobín B', coachName: 'Nel Ayudante', coachId: null, role: 'AssistantCoach', status: 'Pending', validFrom: '2026-08-01', validUntil: '2027-06-30' },
    ],
    highlights: { perPlayer: 10, perStaff: 200, players: 7, staff: 3 },
  },
  coach: null,
});

const coachSubscription = (over: Partial<CoachSubscriptionDto> = {}): MySubscriptionDto => ({
  holder: 'Coach',
  catalog,
  club: null,
  coach: {
    clubs: [{
      clubId: 'club',
      clubName: 'CD Vallobín',
      status: 'Active',
      validUntil: '2027-08-01',
      daysLeft: 235,
      renews: true,
      teams: [{ teamId: 'a', teamName: 'CD Vallobín', teamCrestUrl: null, squadId: 'sq1', role: 'HeadCoach', validFrom: '2026-08-01', validUntil: '2027-06-30' }],
      storage: [teamSpace('a', 'CD Vallobín', 5e9)],
    }],
    individual: null,
    highlights: { saved: 12, max: 200, clubName: 'CD Vallobín', clubIncluded: null, clubUsed: 12, ownLicense: false, canSave: true },
    ...over,
  },
});

async function open(data: MySubscriptionDto) {
  vi.spyOn(api.licensing, 'subscription').mockResolvedValue(data);
  const wrapper = mount(MySubscriptionView, { global: { plugins: [router], stubs: { teleport: true } } });
  await flushPromises();
  return wrapper;
}

describe('«Mi suscripción»', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('el club ve su licencia, lo contratado, los vídeos, las jugadas y quién ocupa cada licencia de técnico', async () => {
    storeSession({ account: clubAccount() });
    const wrapper = await open(clubSubscription());
    const text = wrapper.text();

    expect(text).toContain('Licencia del club');
    expect(text).toContain('Próximo cobro');
    expect(text).toContain('Tus licencias');
    expect(text).toContain(`3 × ${formatPrice(9000)}/año`);
    expect(text).toContain('Vídeos guardados');
    expect(text).toContain('Qué ocupa cada partido');
    expect(text).toContain('Jugadas destacadas');
    expect(text).toContain('Equipos y cuerpo técnico');
    expect(text).toContain('Abel Pablo');
    expect(text).toContain('Nel Ayudante');
    expect(text).toContain('Nombrar a un técnico');
  });

  it('el club ve para cuántos técnicos es su licencia, en todos sus equipos (09-12-2026)', async () => {
    storeSession({ account: clubAccount() });
    const wrapper = await open(clubSubscription());
    const text = wrapper.text().replace(/\s+/g, ' ');

    expect(text).toContain('Licencia para 3 técnicos en todos tus equipos: en teoría, 3 equipos con un entrenador cada uno.');
    expect(text).toContain('2 en uso · 1 libre');
  });

  it('con todas las licencias de técnico ocupadas dice qué hace falta para nombrar a otro', async () => {
    storeSession({ account: clubAccount() });
    const data = clubSubscription();
    data.club!.license = { ...data.club!.license, staffInUse: 3 };
    const wrapper = await open(data);

    expect(wrapper.text()).toContain('añade licencias de técnico');
    expect(wrapper.text()).not.toContain('Nombrar a un técnico');
  });

  it('el técnico ve solo lo suyo: hasta cuándo le cubre su club, su equipo, el espacio de su equipo y sus jugadas, sin lo que paga el club', async () => {
    storeSession({ account: coachAccount() });
    const wrapper = await open(coachSubscription());
    const text = wrapper.text();

    expect(text).toContain('Te cubre la licencia de');
    expect(text).toContain('Se renueva sola');
    expect(text).toContain('Abrir la plantilla');
    expect(text).toContain('Vídeos guardados de tu equipo');
    expect(text).toContain('5 GB de 50 GB');
    expect(text).not.toContain('CD Vallobín B');
    expect(text).toContain('12 de 200 guardadas');
    expect(text).toContain('Te las cubre CD Vallobín.');
    expect(text).toContain('No la necesitas');
    expect(text).not.toContain('Próximo cobro');
    expect(text).not.toContain('Tus licencias');
    expect(text).not.toContain('Equipos y cuerpo técnico');
  });

  it('el técnico sin club ve su licencia individual en prueba y cómo contratarla', async () => {
    storeSession({ account: coachAccount() });
    const wrapper = await open(coachSubscription({
      clubs: [],
      individual: {
        licenseId: 'l1', holder: 'Coach', holderName: 'Abel Pablo', status: 'Trial', trialEndsOn: '2027-01-08', paidUntil: null,
        validUntil: '2027-01-08', daysLeft: 30, contracted: false, interval: null, autoRenew: false, nextInterval: null, renewsOn: null,
        renewalPriceCents: null, price: catalog.individualCoach, coveredByClub: false,
      },
      highlights: { saved: 0, max: 200, clubName: null, clubIncluded: null, clubUsed: 0, ownLicense: true, canSave: true },
    }));
    const text = wrapper.text();

    expect(text).not.toContain('Te cubre la licencia de');
    expect(text).toContain('Prueba gratis hasta el');
    expect(text).toContain('Contratar mi licencia');
    expect(text).toContain('Te las cubre tu licencia individual.');
  });
});

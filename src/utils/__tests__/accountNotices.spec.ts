import { describe, expect, it } from 'vitest';
import type { ClubLicenseDto } from '@/types/api';
import { licenseEndingNotices, verificationNotice } from '@/utils/accountNotices';

const license = (overrides: Partial<ClubLicenseDto> = {}) =>
  ({
    clubId: 'club-1',
    clubName: 'CD Vallobín',
    status: 'Trial',
    validUntil: '2026-12-15',
    daysLeft: 6,
    autoRenew: false,
    teams: [{ teamId: 't-1', teamName: 'Vallobín' }, { teamId: 't-2', teamName: 'Vallobín B' }],
    ...overrides,
  }) as ClubLicenseDto;

describe('aviso «Verifica tu cuenta» de la campanita', () => {
  it('sin pedir otro: el correo del alta y la acción para pedirlo', () => {
    const notice = verificationNotice('prueba@prueba.com', null);

    expect(notice).toMatchObject({ key: 'verify-account', title: 'Verifica tu cuenta', action: 'resend-verification' });
    expect(notice.message).toBe('Abre el enlace del correo que te mandamos al darte de alta a prueba@prueba.com.');
    expect(notice.help?.text).toContain('El enlace dura 7 días');
  });

  it('pedido otro: a qué correo se ha mandado (la misma clave: no vuelve a contar como nuevo)', () => {
    const notice = verificationNotice('prueba@prueba.com', 'prueba@prueba.com');

    expect(notice.key).toBe('verify-account');
    expect(notice.message).toBe('Te hemos mandado el correo a prueba@prueba.com: abre el enlace para verificar tu cuenta.');
  });

  it('sin el correo en la sesión, no se lo inventa', () => {
    expect(verificationNotice(null, null).message).toBe('Abre el enlace del correo que te mandamos al darte de alta.');
  });
});

describe('aviso de la prueba del club que acaba', () => {
  it('la última semana de una prueba sin contratar: de qué club, qué equipos y hasta cuándo', () => {
    const [notice, ...rest] = licenseEndingNotices([license()]);

    expect(rest).toHaveLength(0);
    expect(notice).toMatchObject({ key: 'license-ending:club-1:2026-12-15', label: 'Licencia · tu club', title: 'La prueba de CD Vallobín acaba en 6 días' });
    expect(notice!.message).toContain('Cubre a Vallobín, Vallobín B hasta el');
    expect(notice!.message).toContain('Recuérdaselo a tu club');
  });

  it('dice «hoy» y «mañana» los dos últimos días', () => {
    expect(licenseEndingNotices([license({ daysLeft: 0 })])[0]!.title).toBe('La prueba de CD Vallobín acaba hoy');
    expect(licenseEndingNotices([license({ daysLeft: 1 })])[0]!.title).toBe('La prueba de CD Vallobín acaba mañana');
  });

  it('no avisa si falta más de una semana, si ya está contratada, pagada o caducada', () => {
    expect(
      licenseEndingNotices([
        license({ daysLeft: 8 }),
        license({ autoRenew: true }),
        license({ status: 'Active' }),
        license({ status: 'Expired', daysLeft: 0 }),
      ]),
    ).toEqual([]);
  });
});

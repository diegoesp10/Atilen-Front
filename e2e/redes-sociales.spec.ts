import { expect, type Page, test } from '@playwright/test';
import { fakeJwt, mockApi, reply } from './support/mockApi';

const TEAM_ID = '33333333-3333-4333-8333-333333333333';
const EMPTY = { website: null, instagram: null, x: null, facebook: null, tikTok: null, youTube: null };

const team = {
  teamId: TEAM_ID,
  teamName: 'CD Vallobín',
  teamShortName: 'VAL',
  teamCrestUrl: null,
  competitionId: 'comp-1',
  competitionName: 'Tercera Asturfútbol',
  seasonId: 'season-2026',
  seasonLabel: '2026-27',
  seasonEndsOn: '2027-06-30',
  squadId: null,
  activeAppointments: 0,
  activePlayers: 0,
  license: 'Active',
  licenseValidUntil: '2027-06-30',
};

const club = (socialLinks: Record<string, string | null>) => ({
  type: 'Club',
  player: null,
  coach: null,
  club: { id: '22222222-2222-4222-8222-222222222222', name: 'CD Vallobín', teams: [team], appointments: [], availableFilials: [], verifiedAt: '2026-11-20T10:00:00Z', socialLinks },
  independent: false,
  verifiedAt: '2026-11-20T10:00:00Z',
});

// La ficha pública del equipo, tal como la da la API a cualquiera (también sin cuenta).
const teamDetail = (clubSocialLinks: Record<string, string | null> | null) => ({
  id: TEAM_ID,
  name: 'CD Vallobín',
  shortName: 'VAL',
  crestUrl: null,
  season: {
    id: 'season-2026', label: '2026-27', competitionId: 'comp-1', competitionName: 'Tercera Asturfútbol',
    level: 'Regional', region: 'Asturias', startsOn: '2026-07-01', endsOn: '2027-06-30',
  },
  standing: null,
  rosterPublished: false,
  roster: [],
  squad: null,
  profile: null,
  officialUrl: null,
  staff: null,
  sourceUrl: null,
  clubVerifiedAt: '2026-11-20T10:00:00Z',
  clubSocialLinks,
});

// Ninguna anchura, del móvil más estrecho a la pantalla más grande, saca la página por los lados.
async function expectNoOverflow(page: Page) {
  for (const width of [280, 320, 375, 768, 1024, 1366, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `desborde a ${width} px`).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

test.describe('redes sociales del club', () => {
  test('el club las pone en Configuración, cada error sale en su campo y luego salen en la ficha pública de su equipo', async ({ page }) => {
    let saved: Record<string, string | null> = { ...EMPTY };
    const token = fakeJwt({ email: 'secretaria@vallobin.es' });
    const api = await mockApi(page, {
      'POST /api/auth/login': () => ({ accessToken: token, expiresAt: new Date(Date.now() + 900_000).toISOString(), account: club(saved) }),
      'GET /api/auth/me': () => club(saved),
      'PUT /api/clubs/me/social-links': (call) => {
        const body = call.body as Record<string, string | null>;
        if (body.facebook?.includes('instagram.com')) {
          return reply(400, {
            title: 'Datos no válidos',
            status: 400,
            errors: { facebook: ['Eso no es un perfil de Facebook: pega el enlace de vuestro perfil (https://…) o escribe solo el usuario.'] },
          });
        }
        saved = {
          ...EMPTY,
          instagram: body.instagram ? 'https://www.instagram.com/cdvallobin' : null,
          facebook: body.facebook ? 'https://www.facebook.com/cdvallobin' : null,
          youTube: body.youTube ? 'https://www.youtube.com/@CDVallobin' : null,
        };
        return saved;
      },
      'GET /api/teams/:teamId': () => teamDetail(saved),
      'GET /api/teams/:teamId/matches': () => [],
    });

    await page.goto('/login');
    await page.getByLabel('Email').fill('secretaria@vallobin.es');
    await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'));

    await page.goto('/configuracion');
    const card = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Redes sociales' }) });
    await expect(card).toBeVisible();
    await expect(card.getByRole('button', { name: 'Guardar las redes' })).toBeDisabled();
    await expectNoOverflow(page);

    // Con un perfil de Instagram donde va el de Facebook, el error sale debajo de Facebook y nada se guarda.
    await card.locator('#club-social-instagram').fill('@cdvallobin');
    await card.locator('#club-social-facebook').fill('https://www.instagram.com/cdvallobin');
    await card.getByRole('button', { name: 'Guardar las redes' }).click();
    await expect(card.locator('#club-social-facebook')).toHaveAttribute('aria-invalid', 'true');
    await expect(card.locator('#club-social-facebook-error')).toContainText('Eso no es un perfil de Facebook');

    await card.locator('#club-social-facebook').fill('facebook.com/cdvallobin');
    await card.locator('#club-social-youTube').fill('https://www.youtube.com/@CDVallobin/videos');
    await card.getByRole('button', { name: 'Guardar las redes' }).click();
    await expect(card).toContainText('Guardadas: ya salen en la ficha de tus equipos.');
    // Se queda con la dirección que guardó la API.
    await expect(card.locator('#club-social-instagram')).toHaveValue('https://www.instagram.com/cdvallobin');
    expect(api.callsTo('PUT /api/clubs/me/social-links')).toHaveLength(2);
    await expectNoOverflow(page);

    // La ficha pública del equipo las enseña, cada una a su red en otra pestaña.
    await card.getByRole('link', { name: 'Ver la ficha pública' }).click();
    await page.waitForURL(`**/equipos/${TEAM_ID}`);
    const social = page.getByRole('list', { name: 'Redes sociales del club' });
    await expect(social.getByRole('link')).toHaveCount(3);
    const instagram = social.getByRole('link', { name: /^Instagram: @cdvallobin/ });
    await expect(instagram).toHaveAttribute('href', 'https://www.instagram.com/cdvallobin');
    await expect(instagram).toHaveAttribute('target', '_blank');
    await expect(instagram).toHaveAttribute('rel', 'noopener noreferrer');
    await expectNoOverflow(page);
  });

  test('sin redes, la ficha pública no enseña el apartado', async ({ page }) => {
    await mockApi(page, {
      'GET /api/teams/:teamId': () => teamDetail(null),
      'GET /api/teams/:teamId/matches': () => [],
    });

    await page.goto(`/equipos/${TEAM_ID}`);
    await expect(page.getByRole('heading', { name: 'CD Vallobín' })).toBeVisible();
    await expect(page.getByRole('list', { name: 'Redes sociales del club' })).toHaveCount(0);
    await expect(page.getByText('Redes sociales', { exact: true })).toHaveCount(0);
  });
});

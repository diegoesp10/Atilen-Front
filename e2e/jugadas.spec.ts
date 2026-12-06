import { expect, type Page, test } from '@playwright/test';
import { fakeJwt, mockApi } from './support/mockApi';

// Jugadas destacadas: la biblioteca del técnico en su Agenda y «Mis jugadas» del jugador, con la API simulada (el
// recorte de verdad lo hace el servicio de vídeo; aquí solo cuenta lo que se ve y lo que manda la web).
const COACH_ID = '22222222-2222-4222-8222-222222222222';
const PLAYER_ID = '33333333-3333-4333-8333-333333333333';

const coach = {
  type: 'Coach',
  player: null,
  coach: { id: COACH_ID, displayName: 'Abel Pablo', squads: [], appointments: [], photoUrl: null },
  club: null,
  independent: false,
  verifiedAt: '2026-11-20T10:00:00Z',
};

const player = {
  type: 'Player',
  player: { id: PLAYER_ID, displayName: 'Pelayo Fernández', position: 'Forward', birthDate: null, squad: null, photoUrl: null, publicProfile: false },
  coach: null,
  club: null,
  independent: true,
  verifiedAt: '2026-11-20T10:00:00Z',
};

const highlight = (overrides: Record<string, unknown>) => ({
  id: 'h-gol',
  title: 'Golazo de Pelayo',
  kind: 'Goal',
  origin: 'Manual',
  sentBy: null,
  videoId: 'video-1',
  matchId: 'match-1',
  squadId: 'squad-1',
  teamId: 'team-1',
  teamName: 'CD Vallobín',
  matchTitle: 'CD Vallobín vs Real Titánico',
  kickoffAt: '2026-10-30T16:00:00Z',
  startSeconds: 754.3,
  endSeconds: 764.3,
  durationSeconds: 10,
  status: 'Ready',
  height: 1080,
  hasPoster: false,
  players: [{ squadPlayerId: 'sp-pelayo', name: 'Pelayo Fernández' }],
  canSend: true,
  canEditPlayers: true,
  createdAt: '2026-12-06T18:00:00Z',
  ...overrides,
});

async function enter(page: Page, account: typeof coach | typeof player, path: string, handlers: Parameters<typeof mockApi>[1]) {
  const api = await mockApi(page, {
    'POST /api/auth/login': () => ({ accessToken: fakeJwt({ email: 'cuenta@datosfake.test' }), expiresAt: new Date(Date.now() + 900_000).toISOString(), account }),
    'GET /api/auth/me': () => account,
    ...handlers,
  });
  await page.goto(path);
  await page.getByLabel('Email').fill('cuenta@datosfake.test');
  await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  return api;
}

const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe('jugadas destacadas', () => {
  test('el técnico las tiene en «Jugadas» de su Agenda, las filtra y manda una a su protagonista', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const api = await enter(page, coach, '/agenda/jugadas', {
      'GET /media/highlights': () => [
        highlight({}),
        highlight({ id: 'h-parada', title: 'Paradón de Iyán', kind: 'Save', origin: 'Ojeador', status: 'Rendering', players: [] }),
      ],
      'GET /media/highlights/:id/recipients': () => ({
        highlightId: 'h-gol',
        players: [
          { squadPlayerId: 'sp-pelayo', name: 'Pelayo Fernández', position: 'Forward', hasAccount: true, alreadyHas: false, protagonist: true },
          { squadPlayerId: 'sp-xuan', name: 'Xuan Sin Cuenta', position: 'Defender', hasAccount: false, alreadyHas: false, protagonist: false },
        ],
      }),
      'POST /media/highlights/:id/send': () => ({ highlightId: 'h-gol', sent: ['Pelayo Fernández'], skipped: [] }),
    });

    await expect(page.getByRole('link', { name: /Jugadas/ })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByText('2 jugadas')).toBeVisible();
    await expect(page.getByText('Golazo de Pelayo')).toBeVisible();
    await expect(page.getByText('Preparándose')).toBeVisible();
    await expect(page.getByText('Del Ojeador')).toBeVisible();

    await page.getByRole('radio', { name: 'Parada (1)' }).click();
    await expect(page.getByText('Golazo de Pelayo')).toBeHidden();
    await expect(page.getByText('Paradón de Iyán')).toBeVisible();
    await page.getByRole('radio', { name: 'Todas (2)' }).click();

    await page.getByRole('listitem').filter({ hasText: 'Golazo de Pelayo' }).getByRole('button', { name: 'Mandar' }).click();
    const dialog = page.getByRole('dialog', { name: 'Mandar «Golazo de Pelayo»' });
    await expect(dialog.getByRole('checkbox', { name: /Pelayo Fernández/ })).toBeChecked();
    await expect(dialog.getByRole('checkbox', { name: /Xuan Sin Cuenta/ })).toBeDisabled();
    await expect(dialog.getByText('Sin cuenta en la app')).toBeVisible();
    await dialog.getByRole('button', { name: 'Mandar (1)' }).click();
    await expect(dialog.getByText('Mandada a Pelayo Fernández.')).toBeVisible();
    expect(api.callsTo('POST /media/highlights/:id/send')[0]?.body).toEqual({ squadPlayerIds: ['sp-pelayo'] });
  });

  test('el jugador ve en «Mis jugadas» la que le mandaron, sin poder mandarla, también en el móvil', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await enter(page, player, '/mis-jugadas', {
      'GET /api/passes/mine': () => ({ passes: [], requests: [], toRedeem: [] }),
      'GET /media/highlights': () => [highlight({ origin: 'Sent', sentBy: 'Abel Pablo', canSend: false, canEditPlayers: false })],
    });

    await expect(page.getByRole('heading', { name: 'Mis jugadas' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Mis jugadas' })).toBeVisible();
    await expect(page.getByText('Te la mandó Abel Pablo')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ver', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Mandar' })).toHaveCount(0);

    for (const width of [375, 280]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(page.getByText('Golazo de Pelayo')).toBeVisible();
      expect(await noSideScroll(page)).toBe(true);
    }
  });
});

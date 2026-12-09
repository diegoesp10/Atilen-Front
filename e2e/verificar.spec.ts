import { expect, test } from '@playwright/test';
import { fakeJwt, mockApi, reply } from './support/mockApi';

// Una cuenta de club recién dada de alta: entra sin verificar.
const club = (verifiedAt: string | null) => ({
  type: 'Club',
  player: null,
  coach: null,
  club: { id: '22222222-2222-4222-8222-222222222222', name: 'CD Vallobín', teams: [], appointments: [], availableFilials: [] },
  independent: false,
  verifiedAt,
});

const TOO_SOON = 'El correo para verificar la cuenta se acaba de mandar: espera un par de minutos antes de pedir otro (como mucho 5 al día).';

test.describe('verificar la cuenta', () => {
  test('sin verificar lo avisa la campanita, desde ahí y desde Configuración se manda el correo, un aviso flotante lo confirma y el aviso lleva a su ficha', async ({ page }) => {
    let verifiedAt: string | null = null;
    let sent = 0;
    const token = fakeJwt({ email: 'secretaria@vallobin.es' });
    const api = await mockApi(page, {
      'POST /api/auth/login': () => ({ accessToken: token, expiresAt: new Date(Date.now() + 900_000).toISOString(), account: club(verifiedAt) }),
      'GET /api/auth/me': () => club(verifiedAt),
      'GET /api/alerts': () => ({ unread: 0, alerts: [], stamp: 'vacia' }),
      // El primero sale; pedir otro enseguida choca con el límite.
      'POST /api/auth/verification': () =>
        ++sent === 1 ? { email: 'secretaria@vallobin.es' } : reply(409, { status: 409, detail: TOO_SOON, code: 'auth.verification_too_soon' }),
    });

    await page.goto('/login');
    await page.getByLabel('Email').fill('secretaria@vallobin.es');
    await page.getByLabel('Contraseña', { exact: true }).fill('Vallobín-2026!');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();

    // Ya no hay banda bajo la cabecera: la campanita cuenta el aviso y, al abrirla, dice a qué correo llegó.
    await expect(page.getByText('Verifica tu cuenta:')).toHaveCount(0);
    const bell = page.getByRole('button', { name: 'Avisos: 1 sin leer' });
    await expect(bell).toBeVisible();
    await bell.click();
    const panel = page.getByRole('dialog', { name: 'Avisos' });
    await expect(panel).toContainText('Verifica tu cuenta');
    await expect(panel).toContainText('secretaria@vallobin.es');
    await expect(page.getByRole('button', { name: 'Avisos', exact: true })).toBeVisible();

    // «Mandarme otro correo»: lo confirma un aviso flotante y el aviso de la campanita lo dice.
    await panel.getByRole('button', { name: 'Mandarme otro correo' }).click();
    const toasts = page.getByRole('list', { name: 'Notificaciones' });
    await expect(toasts).toContainText('Correo enviado a secretaria@vallobin.es');
    await expect(panel).toContainText('Te hemos mandado el correo a secretaria@vallobin.es');
    // Arriba a la izquierda, bajo la cabecera.
    const box = (await toasts.boundingBox())!;
    expect(box.x).toBeLessThan(80);
    expect(box.y).toBeLessThan(120);

    // Otra vez enseguida: el límite, también en un aviso flotante (sustituye al anterior), nunca en rojo en la campanita.
    await panel.getByRole('button', { name: 'Mandarlo otra vez' }).click();
    await expect(toasts).toContainText(TOO_SOON);
    await expect(toasts).not.toContainText('Correo enviado a');
    await expect(panel).not.toContainText(TOO_SOON);
    expect(api.callsTo('POST /api/auth/verification')).toHaveLength(2);
    await toasts.getByRole('button', { name: 'Cerrar el aviso' }).click();
    await expect(toasts.getByRole('listitem')).toHaveCount(0);

    // Cerrar el aviso flotante no cierra la campanita; pulsar el aviso lleva a su ficha en «Avisos», con lo que hay que hacer.
    await expect(panel).toBeVisible();
    await panel.getByRole('link', { name: 'Verifica tu cuenta' }).click();
    await expect(page).toHaveURL(/\/avisos\?ver=verify-account$/);
    await expect(panel).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: 'Avisos' })).toBeVisible();
    const notice = page.getByRole('article', { name: 'Verifica tu cuenta' });
    await expect(notice).toBeFocused();
    await expect(notice).toContainText('Abre el correo de Atilen que te llegó a secretaria@vallobin.es.');
    await expect(notice.getByRole('button', { name: 'Mandarlo otra vez' })).toBeVisible();

    // En Configuración, la tarjeta, que comparte lo pedido con la campanita.
    await page.goto('/configuracion');
    const card = page.getByTestId('verify-account-card');
    await expect(card).toBeVisible();
    await expect(card).toContainText('Llega a secretaria@vallobin.es, el correo de tu cuenta.');
    await expect(page.getByText('Sin verificar', { exact: true })).toBeVisible();

    sent = 0;
    await card.getByRole('button', { name: 'Mandarme el correo' }).click();
    await expect(card).toContainText('Te lo hemos mandado a secretaria@vallobin.es');
    await expect(toasts).toContainText('Correo enviado a secretaria@vallobin.es');
    await expect(card.getByRole('button', { name: 'Mandarlo otra vez' })).toBeVisible();

    // Abre el enlace en otra pestaña y vuelve: la tarjeta se va y «Cuenta» dice desde cuándo.
    verifiedAt = '2026-12-05T18:00:00Z';
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(card).toBeHidden();
    await expect(page.getByText('Verificada desde el')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Club verificado desde/ })).toBeVisible();
    // Y la campanita ya no lo cuenta.
    await expect(page.getByRole('button', { name: 'Avisos', exact: true })).toBeVisible();
  });
});

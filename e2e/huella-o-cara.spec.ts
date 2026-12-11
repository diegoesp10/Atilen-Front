import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { fakeJwt, mockApi, reply, type ApiCall } from './support/mockApi';

// Entrar con huella o cara con WebAuthn de verdad: Chromium con un autenticador virtual (el «dispositivo», con la persona
// siempre verificada, como tras la huella o la cara) y la API simulada, que comprueba lo que de verdad le llega del
// navegador (el reto, el tipo de operación, la web y la misma credencial al dar de alta y al entrar). La firma la
// comprueba la API de verdad en sus pruebas (Atilen.Api.Tests, Auth/PasskeyTests).
const coach = {
  type: 'Coach',
  player: null,
  coach: { id: '33333333-3333-4333-8333-333333333333', displayName: 'Pepe Rivero', squads: [], appointments: [], photoUrl: null },
  club: null,
  independent: true,
  verifiedAt: '2026-11-01T10:00:00Z',
};

const EMAIL = 'pepe@vallobin.es';
const PASSWORD = 'Vallobín-2026!';
const USER_HANDLE = Buffer.from('33333333-aaaa-4bbb-8ccc-333333333333').toString('base64url');
const challenge = () => Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');

// El autenticador de la plataforma (el lector de huella o la cámara del propio ordenador), con passkeys guardadas en él.
async function addDevice(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  return { cdp, authenticatorId };
}

function clientData(call: ApiCall) {
  const credential = (call.body as { credential: { response: { clientDataJSON: string } } }).credential;
  return JSON.parse(Buffer.from(credential.response.clientDataJSON, 'base64url').toString()) as { type: string; challenge: string; origin: string };
}

function fakeApi(page: Page) {
  const issued = new Map<string, string>();
  let registered: string | null = null;
  const session = () => ({ accessToken: fakeJwt({ email: EMAIL }), expiresAt: new Date(Date.now() + 900_000).toISOString(), account: coach });

  return mockApi(page, {
    'POST /api/auth/login': session,
    'GET /api/auth/me': () => coach,
    'GET /api/alerts': () => ({ unread: 0, alerts: [], stamp: 'vacia' }),
    'GET /api/auth/password': () => ({ changedAt: null, canChange: true, nextChangeAt: null }),
    'GET /api/auth/passkeys': () =>
      registered ? [{ id: registered, name: 'Ordenador con Windows', createdAt: '2026-12-11T10:00:00Z', synced: false }] : [],
    'POST /api/auth/passkeys/registration/options': (call) => {
      if ((call.body as { password: string }).password !== PASSWORD)
        return reply(400, { status: 400, detail: 'Revisa los datos', errors: { password: ['La contraseña actual no es correcta.'] } });
      const value = challenge();
      issued.set('alta', value);
      return {
        challengeId: 'alta',
        options: {
          challenge: value,
          rp: { id: 'localhost', name: 'Atilen' },
          user: { id: USER_HANDLE, name: EMAIL, displayName: 'Pepe Rivero' },
          pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
          authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
          attestation: 'none',
          timeout: 60_000,
          excludeCredentials: [],
        },
      };
    },
    'POST /api/auth/passkeys': (call) => {
      const body = call.body as { challengeId: string; credential: { id: string; rawId: string; response: Record<string, unknown> }; name: string };
      const data = clientData(call);
      if (data.type !== 'webauthn.create' || data.challenge !== issued.get(body.challengeId) || data.origin !== call.headers.origin
        || body.credential.id !== body.credential.rawId || typeof body.credential.response.attestationObject !== 'string')
        return reply(409, { status: 409, detail: 'No hemos podido guardar este dispositivo.', code: 'auth.passkey_rejected' });
      registered = body.credential.id;
      return { id: registered, name: body.name, createdAt: '2026-12-11T10:00:00Z', synced: false };
    },
    'POST /api/auth/passkeys/sign-in/options': () => {
      const value = challenge();
      issued.set('entrada', value);
      return { challengeId: 'entrada', options: { challenge: value, rpId: 'localhost', userVerification: 'required', timeout: 60_000 } };
    },
    'POST /api/auth/passkeys/sign-in': (call) => {
      const body = call.body as { credential: { id: string; response: { userHandle: string | null; signature: string } } };
      const data = clientData(call);
      const valid = data.type === 'webauthn.get' && data.challenge === issued.get('entrada') && data.origin === call.headers.origin
        && body.credential.id === registered && body.credential.response.userHandle === USER_HANDLE && !!body.credential.response.signature;
      return valid ? session() : reply(401, { status: 401, detail: 'No hemos podido entrar con la huella o la cara de este dispositivo.', code: 'auth.passkey_invalid' });
    },
  });
}

async function signInWithPassword(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

async function forgetSession(page: Page) {
  await page.evaluate(() => localStorage.clear());
  await page.context().clearCookies();
}

async function storedCredentials(cdp: CDPSession, authenticatorId: string) {
  return (await cdp.send('WebAuthn.getCredentials', { authenticatorId })).credentials;
}

test.describe('entrar con huella o cara', () => {
  test('se añade el dispositivo en Configuración con la contraseña y después se entra con él sin escribirla', async ({ page }) => {
    // Solo el botón: sin las sugerencias del campo del email, que con un autenticador virtual no tienen quién las elija.
    await page.addInitScript(() => {
      PublicKeyCredential.isConditionalMediationAvailable = () => Promise.resolve(false);
    });
    const { cdp, authenticatorId } = await addDevice(page);
    const api = await fakeApi(page);

    await signInWithPassword(page);
    await page.goto('/configuracion');
    const card = page.getByTestId('passkeys-card');
    await expect(card.getByText('Aún no has añadido ningún dispositivo.')).toBeVisible();
    await card.getByRole('button', { name: 'Añadir este dispositivo' }).click();
    await card.getByLabel('Tu contraseña').fill(PASSWORD);
    await expect(card.getByLabel('Nombre para reconocerlo')).toHaveValue('Ordenador con Windows');
    await card.getByRole('button', { name: 'Continuar' }).click();

    await expect(card.getByText('«Ordenador con Windows» añadido.')).toBeVisible();
    await expect(card.getByRole('listitem')).toHaveCount(1);
    const [stored] = await storedCredentials(cdp, authenticatorId);
    expect(stored).toMatchObject({ isResidentCredential: true, rpId: 'localhost' });
    expect(Buffer.from(stored.userHandle!, 'base64').toString('base64url')).toBe(USER_HANDLE);

    await forgetSession(page);
    await page.goto('/login');
    await page.getByRole('button', { name: 'Entrar con huella o cara', exact: true }).click();

    await expect(page).not.toHaveURL(/\/login/);
    expect(await page.evaluate(() => localStorage.getItem('tt.token'))).toBeTruthy();
    expect(api.callsTo('POST /api/auth/passkeys/sign-in')[0]?.body).toMatchObject({ challengeId: 'entrada', rememberMe: true });
    expect(api.callsTo('POST /api/auth/login')).toHaveLength(1);
  });

  test('con la contraseña mal no se llega a pedir la huella', async ({ page }) => {
    const { cdp, authenticatorId } = await addDevice(page);
    await fakeApi(page);

    await signInWithPassword(page);
    await page.goto('/configuracion');
    const card = page.getByTestId('passkeys-card');
    await card.getByRole('button', { name: 'Añadir este dispositivo' }).click();
    await card.getByLabel('Tu contraseña').fill('otra');
    await card.getByRole('button', { name: 'Continuar' }).click();

    await expect(card.getByText('La contraseña actual no es correcta.')).toBeVisible();
    expect(await storedCredentials(cdp, authenticatorId)).toHaveLength(0);
  });

  test('sin passkey de Atilen en el dispositivo, «Entrar» sigue con la contraseña y no enseña ningún error', async ({ page }) => {
    await page.addInitScript(() => {
      PublicKeyCredential.isConditionalMediationAvailable = () => Promise.resolve(false);
    });
    await addDevice(page);
    const api = await fakeApi(page);

    await page.goto('/login');
    await page.getByRole('button', { name: 'Entrar con huella o cara', exact: true }).click();

    await expect(page.getByRole('button', { name: 'Entrar con huella o cara', exact: true })).toBeEnabled();
    await expect(page.getByText(/No hemos podido|Vuelve a intentarlo/)).toHaveCount(0);
    expect(api.callsTo('POST /api/auth/passkeys/sign-in')).toHaveLength(0);
    await expect(page).toHaveURL(/\/login/);
  });
});

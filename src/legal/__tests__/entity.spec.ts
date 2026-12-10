import { describe, expect, it } from 'vitest';
import {
  competitionSources,
  copyrightHolderOf,
  dataSourceLabel,
  dataSources,
  isPlaceholder,
  legalEntity,
  openStreetMapCopyrightUrl,
  placeSources,
  thirdPartyLicensesUrl,
} from '@/legal/entity';
import { THIRD_PARTY_LICENSES_FILE } from '../../../build/thirdPartyLicenses';

describe('licencias del software de terceros', () => {
  it('las condiciones enlazan el archivo que genera el build, en la raíz de la web', () => {
    expect(thirdPartyLicensesUrl).toBe(`/${THIRD_PARTY_LICENSES_FILE}`);
  });
});

describe('pasarela de pago', () => {
  it('ya no es un marcador: Stripe, con su política de privacidad enlazada', () => {
    expect(isPlaceholder(legalEntity.payments)).toBe(false);
    expect(legalEntity.payments).toContain('Stripe Payments Europe');
    expect(new URL(legalEntity.paymentsPrivacyUrl).hostname).toBe('stripe.com');
  });
});

describe('titular del «©» del pie', () => {
  it('es el titular de los textos legales cuando ya está rellenado', () => {
    expect(copyrightHolderOf('Otineb, S.L.')).toBe('Otineb, S.L.');
  });

  it('mientras el titular sea un marcador entre corchetes, firma la marca', () => {
    expect(isPlaceholder('[Nombre o razón social del titular]')).toBe(true);
    expect(copyrightHolderOf('[Nombre o razón social del titular]')).toBe('Atilen');
  });
});

describe('fuentes de datos', () => {
  it('cada fuente tiene un identificador único, su web y al menos un dato con su finalidad', () => {
    const ids = dataSources.map((source) => source.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const source of dataSources) {
      expect(source.id).toMatch(/^[a-z0-9-]+$/);
      expect(new URL(source.url).protocol).toBe('https:');
      expect(new URL(source.url).hostname.endsWith(source.site)).toBe(true);
      expect(source.uses.length).toBeGreaterThan(0);
      for (const use of source.uses) {
        expect(use.data.trim()).not.toBe('');
        expect(use.purpose.trim()).not.toBe('');
      }
    }
    for (const licence of dataSources.flatMap((source) => (source.licence ? [source.licence] : []))) {
      expect(new URL(licence.url).protocol).toBe('https:');
    }
  });

  it('las de la competición y las de los campos son todas, sin repetir ninguna', () => {
    const ids = (list: readonly { id: string }[]) => list.map((source) => source.id).sort();

    expect(ids([...competitionSources, ...placeSources])).toEqual(ids(dataSources));
    expect(competitionSources.length).toBeGreaterThan(0);
  });

  it('OpenStreetMap da la ubicación de los campos y se cita con su licencia ODbL, enlazada a su página de derechos', () => {
    const osm = dataSources.find((source) => source.id === 'openstreetmap');

    expect(osm?.kind).toBe('places');
    expect(osm?.licence?.name).toContain('ODbL');
    expect(osm?.licence?.url).toBe(openStreetMapCopyrightUrl);
    expect(new URL(openStreetMapCopyrightUrl).pathname).toBe('/copyright');
  });

  it('los textos legales citan cada fuente por quién la publica y su web', () => {
    const [first] = dataSources;

    expect(dataSourceLabel(first)).toBe(`${first.publisher} (${first.site})`);
  });
});

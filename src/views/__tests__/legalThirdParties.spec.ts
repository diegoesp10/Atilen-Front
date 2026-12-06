import { mount, RouterLinkStub } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { legalEntity, thirdPartyLicensesUrl } from '@/legal/entity';
import PrivacyView from '@/views/legal/PrivacyView.vue';
import TermsView from '@/views/legal/TermsView.vue';

const mountView = (view: typeof TermsView) => mount(view, { global: { stubs: { RouterLink: RouterLinkStub } } });

describe('terceros en los textos legales', () => {
  it('las condiciones enlazan las licencias del software de terceros que lleva la web', () => {
    const link = mountView(TermsView).get(`a[href="${thirdPartyLicensesUrl}"]`);

    expect(link.text()).toBe('Licencias del software de terceros');
    expect(link.attributes('target')).toBe('_blank');
    expect(link.attributes('rel')).toContain('noopener');
  });

  it('la privacidad nombra a Stripe como pasarela, enlaza su política y explica las transferencias fuera del EEE', () => {
    const wrapper = mountView(PrivacyView);

    expect(wrapper.text()).toContain(`Pagos: ${legalEntity.payments}`);
    expect(wrapper.get(`a[href="${legalEntity.paymentsPrivacyUrl}"]`).attributes('rel')).toContain('noopener');
    expect(wrapper.text()).toContain('Cloudflare, Inc. tiene su sede en Estados Unidos');
    expect(wrapper.text()).toContain('cláusulas contractuales tipo');
    expect(wrapper.text()).not.toContain('no realizamos transferencias internacionales');
  });
});

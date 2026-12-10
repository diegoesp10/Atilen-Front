import { mount, RouterLinkStub } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { dataSources, legalEntity } from '@/legal/entity';
import DataSourcesView from '@/views/legal/DataSourcesView.vue';

const mountView = () => mount(DataSourcesView, { global: { stubs: { RouterLink: RouterLinkStub } } });

describe('página «Fuentes de datos»', () => {
  it('pinta un apartado por cada fuente de la lista, con su ancla y un enlace a su web', () => {
    const wrapper = mountView();

    for (const source of dataSources) {
      const section = wrapper.get(`section#${source.id}`);
      const link = section.get('h2 a');
      expect(link.attributes('href')).toBe(source.url);
      expect(link.attributes('target')).toBe('_blank');
      expect(link.attributes('rel')).toContain('noopener');
      expect(link.text()).toContain(source.site);
      expect(section.text()).toContain(source.publisher);
    }
    expect(wrapper.findAll('section[id]')).toHaveLength(dataSources.length);
  });

  it('cada fuente dice qué se toma y para qué, fila a fila, y sus límites', () => {
    const wrapper = mountView();

    for (const source of dataSources) {
      const section = wrapper.get(`section#${source.id}`);
      const rows = section.findAll('tbody tr');
      expect(rows).toHaveLength(source.uses.length);
      rows.forEach((row, index) => {
        const [data, purpose] = row.findAll('td');
        expect(data.text()).toBe(source.uses[index].data);
        expect(data.attributes('data-label')).toBe('Qué se toma');
        expect(purpose.text()).toBe(source.uses[index].purpose);
        expect(purpose.attributes('data-label')).toBe('Para qué');
      });
      expect(section.findAll('li').map((item) => item.text())).toEqual([...source.limits]);
    }
  });

  it('la fuente con licencia la enseña enlazada; las demás, no', () => {
    const wrapper = mountView();

    for (const source of dataSources) {
      const section = wrapper.get(`section#${source.id}`);
      const licence = source.licence;
      if (!licence) continue;
      const link = section.get(`a[href="${licence.url}"]`);
      expect(link.text()).toBe(licence.name);
      expect(link.attributes('target')).toBe('_blank');
    }
    for (const source of dataSources.filter((s) => !s.licence)) {
      expect(wrapper.get(`section#${source.id}`).text()).not.toContain('licencia');
    }
  });

  it('dice qué hacer si un dato no cuadra y enlaza a los textos legales', () => {
    const wrapper = mountView();

    expect(wrapper.text()).toContain('prevalece el acta oficial');
    expect(wrapper.find(`a[href="mailto:${legalEntity.supportEmail}"]`).exists()).toBe(true);
    expect(wrapper.findAllComponents(RouterLinkStub).map((link) => link.props('to'))).toEqual(['/condiciones', '/privacidad']);
  });
});

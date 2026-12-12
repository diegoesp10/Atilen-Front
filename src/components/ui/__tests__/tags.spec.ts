import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import ResultTag from '@/components/matches/ResultTag.vue';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import CountTag from '@/components/ui/CountTag.vue';
import FilterChip from '@/components/ui/FilterChip.vue';
import IconTag from '@/components/ui/IconTag.vue';
import NoticeBar from '@/components/ui/NoticeBar.vue';
import { noticeLooks, type NoticeKind } from '@/components/ui/notice';
import { tagTones, type TagTone } from '@/components/ui/tag';

const spoken = (text: string) => text.replace(/\s+/g, ' ').trim();

describe('rótulos: marcadores, contadores e iconos', () => {
  it('cada tono va macizo, sin fondos claros ni pastillas', () => {
    for (const tone of Object.keys(tagTones) as TagTone[]) {
      const classes = mount(Badge, { props: { tone }, slots: { default: 'Vigente' } }).classes();

      expect(classes).toContain('tag');
      expect(classes.join(' ')).not.toMatch(/rounded|-soft/);
      for (const name of tagTones[tone].split(' ')) expect(classes).toContain(name);
    }
  });

  it('sin tono, el marcador es el gris que no dice ningún estado y el contador, el que no pide atención', () => {
    expect(mount(Badge).classes()).toContain('bg-neutral-solid');
    expect(mount(CountTag).classes()).toContain('bg-slate-200');
  });

  it('el icono es de adorno y su sitio lo puede ocupar el número de un paso', () => {
    expect(mount(IconTag, { props: { icon: 'futbol' } }).find('[aria-hidden="true"]').exists()).toBe(true);
    expect(mount(IconTag, { slots: { default: '2' } }).text()).toBe('2');
  });

  it('el resultado dice quién ganó a quien no ve el color', () => {
    const wrapper = mount(ResultTag, { props: { outcome: 'win', score: '3-1' } });

    expect(wrapper.get('[aria-hidden="true"]').text()).toBe('V');
    expect(spoken(wrapper.get('.sr-only').element.parentElement!.textContent)).toMatch(/^\S.* 3-1$/);
  });
});

describe('filtros que se pulsan (FilterChip)', () => {
  it('se oye como un botón que se queda pulsado, como una opción de varias o como una acción suelta', () => {
    expect(mount(FilterChip, { props: { active: true } }).attributes()).toMatchObject({ type: 'button', 'aria-pressed': 'true' });

    const option = mount(FilterChip, { props: { active: false, radio: true } });
    expect(option.attributes()).toMatchObject({ role: 'radio', 'aria-checked': 'false' });
    expect(option.attributes('aria-pressed')).toBeUndefined();

    expect(mount(FilterChip).attributes('aria-pressed')).toBeUndefined();
  });

  it('al pulsarlo avisa, y apagado no', async () => {
    const onClick = vi.fn();
    const wrapper = mount(FilterChip, { props: { active: false }, attrs: { onClick } });
    await wrapper.trigger('click');
    await wrapper.setProps({ active: true });
    (wrapper.element as HTMLButtonElement).disabled = true;
    await wrapper.trigger('click');

    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('avisos con su rótulo', () => {
  it('cada tipo dice su palabra y, con `label`, algo más concreto', () => {
    for (const kind of Object.keys(noticeLooks) as NoticeKind[]) {
      const wrapper = mount(Alert, { props: { kind }, slots: { default: 'Texto' } });
      expect(spoken(wrapper.text())).toBe(`${noticeLooks[kind].label}: Texto`);
    }

    const paused = mount(Alert, { props: { kind: 'warning', label: 'En pausa' }, slots: { default: 'Sigue sola' } });
    expect(spoken(paused.text())).toBe('En pausa: Sigue sola');
  });

  it('se anuncia al momento, y lo que no corre prisa, con su role desde fuera', () => {
    expect(mount(Alert).attributes('role')).toBe('alert');
    expect(mount(Alert, { attrs: { role: 'status' } }).attributes('role')).toBe('status');
  });

  it('el de todo lo ancho lleva su acción al final de la frase', () => {
    const wrapper = mount(NoticeBar, {
      props: { kind: 'warning', label: 'Temporada pasada' },
      slots: { default: 'Solo consulta.', action: '<button>Volver a la actual</button>' },
    });

    expect(spoken(wrapper.text())).toBe('Temporada pasada: Solo consulta. Volver a la actual');
  });
});

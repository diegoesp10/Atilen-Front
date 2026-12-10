import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import CoachQualificationsCard from '@/components/coaches/qualifications/CoachQualificationsCard.vue';
import { confirmDialog } from '@/composables/useConfirm';
import { toasts } from '@/composables/useToast';
import { coachQualification, qualificationDocument } from '@/test/factories';
import type { CoachQualificationDto } from '@/types/api';

vi.mock('@/composables/useConfirm', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/composables/useConfirm')>()),
  confirmDialog: vi.fn().mockResolvedValue(true),
}));

// Sin escucha de v-model la tarjeta guarda la lista nueva ella misma y la emite: se ve en la página y en lo emitido.
const mountCard = (qualifications: CoachQualificationDto[], isMe = true) =>
  mount(CoachQualificationsCard, { props: { isMe, modelValue: qualifications }, attachTo: document.body });
const emittedList = (wrapper: ReturnType<typeof mountCard>) => wrapper.emitted('update:modelValue')?.at(-1)?.[0];

// La ventana del formulario va al body: todo se busca ahí.
const page = () => document.body;
const button = (text: string) => [...page().querySelectorAll('button')].find((b) => b.textContent?.trim() === text);
const field = (label: string) =>
  [...page().querySelectorAll('label')].find((l) => l.querySelector('.label')?.textContent === label)!.querySelector<HTMLInputElement>('input, textarea')!;
const toggle = (label: string) =>
  [...page().querySelectorAll<HTMLButtonElement>('[role="switch"]')].find((s) => document.getElementById(s.getAttribute('aria-labelledby')!)?.textContent === label)!;
const fileInput = () => page().querySelector<HTMLInputElement>('input[type="file"]')!;

async function click(element: HTMLElement | undefined) {
  element!.click();
  await flushPromises();
}

async function type(input: HTMLInputElement, value: string) {
  input.value = value;
  input.dispatchEvent(new Event('input'));
  await flushPromises();
}

async function choose(file: File) {
  Object.defineProperty(fileInput(), 'files', { value: [file], configurable: true });
  fileInput().dispatchEvent(new Event('change'));
  await flushPromises();
}

async function submit() {
  page().querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
  await flushPromises();
}

const pdf = (sizeBytes = 2048) => {
  const file = new File(['%PDF-1.7'], 'uefa-a.pdf', { type: 'application/pdf' });
  Object.defineProperty(file, 'size', { value: sizeBytes });
  return file;
};

describe('titulaciones en el perfil de otro técnico', () => {
  it('si no enseña ninguna, la tarjeta no sale', () => {
    mountCard([], false);

    expect(page().textContent).not.toContain('Titulaciones');
  });

  it('se leen como un currículum, con el documento que enseña, sin añadir, editar ni quién la ve', () => {
    mountCard([coachQualification({ showsDocument: true, document: qualificationDocument() })], false);

    const text = page().textContent;
    expect(text).toContain('Licencia UEFA B');
    expect(text).toContain('Título de entrenador · Escuela de Entrenadores de la RFFPA');
    expect(text).toContain('2019 – 2021');
    expect(button('uefa-b.pdf')).toBeDefined();
    expect(button('Añadir titulación')).toBeUndefined();
    expect(text).not.toContain('Editar');
    expect(text).not.toContain('Pública');
  });
});

describe('titulaciones en el perfil propio', () => {
  let addSpy: ReturnType<typeof vi.spyOn>;
  let updateSpy: ReturnType<typeof vi.spyOn>;
  let uploadSpy: ReturnType<typeof vi.spyOn>;
  let dropDocumentSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    addSpy = vi.spyOn(api.coaches, 'addQualification');
    updateSpy = vi.spyOn(api.coaches, 'updateQualification');
    uploadSpy = vi.spyOn(api.coaches, 'uploadQualificationDocument');
    dropDocumentSpy = vi.spyOn(api.coaches, 'deleteQualificationDocument');
    vi.mocked(confirmDialog).mockClear();
  });
  afterEach(() => vi.restoreAllMocks());

  it('sin ninguna invita a añadirlas, y con 30 no deja añadir más', () => {
    mountCard([]);
    expect(page().textContent).toContain('Todavía no has añadido ninguna');
    expect(button('Añadir titulación')!.disabled).toBe(false);

    document.body.innerHTML = '';
    mountCard(Array.from({ length: 30 }, () => coachQualification()));
    expect(button('Añadir titulación')!.disabled).toBe(true);
    expect(button('Añadir titulación')!.title).toContain('como mucho 30 titulaciones');
  });

  it('dice en cada una quién la ve y quién ve su documento', () => {
    mountCard([
      coachQualification({ title: 'Grado en Fisioterapia', isPublic: false, document: qualificationDocument() }),
      coachQualification({ showsDocument: true, document: qualificationDocument() }),
    ]);

    const [private_, shown] = [...page().querySelectorAll('li')].map((li) => li.textContent);
    expect(private_).toContain('Solo tú');
    expect(private_).toContain('Documento solo para ti');
    expect(shown).toContain('Pública');
    expect(shown).toContain('Documento visible');
  });

  it('añade una titulación pública con la propuesta de título y sube el documento a la nueva', async () => {
    const existing = coachQualification();
    const created = coachQualification({ title: 'Licencia UEFA A', startYear: 2022, endYear: 2024 });
    const withDocument = { ...created, showsDocument: true, document: qualificationDocument({ fileName: 'uefa-a.pdf' }) };
    addSpy.mockResolvedValue([created, existing]);
    uploadSpy.mockResolvedValue([withDocument, existing]);
    const wrapper = mountCard([existing]);

    await click(button('Añadir titulación'));
    await type(page().querySelector<HTMLInputElement>('#qualification-title')!, 'uefa a');
    await click(button('Licencia UEFA A'));
    await type(field('Dónde la hiciste'), '  Escuela de Entrenadores de la RFFPA  ');
    await type(field('Año de inicio'), '2022');
    await type(field('Año en que la obtuviste'), '2024');
    expect(toggle('Enseñar también el documento').disabled).toBe(true);
    await click(toggle('Pública en tu perfil'));
    const document_ = pdf();
    await choose(document_);
    await click(toggle('Enseñar también el documento'));
    await submit();

    expect(addSpy).toHaveBeenCalledWith({
      kind: 'CoachingLicense',
      title: 'Licencia UEFA A',
      institution: 'Escuela de Entrenadores de la RFFPA',
      startYear: 2022,
      endYear: 2024,
      inProgress: false,
      details: null,
      isPublic: true,
      showsDocument: true,
    });
    expect(uploadSpy).toHaveBeenCalledWith(created.id, document_);
    expect(emittedList(wrapper)).toEqual([withDocument, existing]);
    expect(page().textContent).not.toContain('Añadir una titulación');
    expect(page().querySelectorAll('li')).toHaveLength(2);
  });

  it('si el documento no se sube, la titulación queda guardada y un aviso lo dice', async () => {
    const created = coachQualification({ title: 'Licencia UEFA A' });
    addSpy.mockResolvedValue([created]);
    uploadSpy.mockRejectedValue(new Error('Se ha cortado la conexión.'));
    const wrapper = mountCard([]);

    await click(button('Añadir titulación'));
    await type(page().querySelector<HTMLInputElement>('#qualification-title')!, 'Licencia UEFA A');
    await choose(pdf());
    await submit();

    expect(emittedList(wrapper)).toEqual([created]);
    expect(toasts).toMatchObject([{ kind: 'error', title: 'La titulación se ha guardado, pero el documento no' }]);
  });

  it('sin título o con los años al revés no llega a guardar', async () => {
    mountCard([]);
    await click(button('Añadir titulación'));

    await submit();
    expect(page().textContent).toContain('Pon el nombre del título.');

    await type(page().querySelector<HTMLInputElement>('#qualification-title')!, 'Grado en Fisioterapia');
    await type(field('Año de inicio'), '2024');
    await type(field('Año en que la obtuviste'), '2020');
    await submit();
    expect(page().textContent).toContain('Revisa los años');
    expect(field('Año en que la obtuviste').getAttribute('aria-invalid')).toBe('true');

    expect(addSpy).not.toHaveBeenCalled();
  });

  it('solo admite un PDF o una imagen de hasta 10 MB como documento', async () => {
    mountCard([]);
    await click(button('Añadir titulación'));

    await choose(new File(['hola'], 'notas.txt', { type: 'text/plain' }));
    expect(page().textContent).toContain('Formato no admitido');

    await choose(pdf(11 * 1024 * 1024));
    expect(page().textContent).toContain('como mucho 10 MB');
  });

  it('al hacerla privada deja de enseñar el documento, y lo guarda así sin tocar el documento', async () => {
    const shown = coachQualification({ showsDocument: true, document: qualificationDocument() });
    updateSpy.mockResolvedValue([{ ...shown, isPublic: false, showsDocument: false }]);
    mountCard([shown]);

    await click(button('Editar'));
    expect(toggle('Enseñar también el documento').getAttribute('aria-checked')).toBe('true');
    await click(toggle('Pública en tu perfil'));
    expect(toggle('Enseñar también el documento').getAttribute('aria-checked')).toBe('false');
    expect(toggle('Enseñar también el documento').disabled).toBe(true);
    await submit();

    expect(updateSpy).toHaveBeenCalledWith(shown.id, expect.objectContaining({ isPublic: false, showsDocument: false }));
    expect(uploadSpy).not.toHaveBeenCalled();
    expect(dropDocumentSpy).not.toHaveBeenCalled();
  });

  it('quitar el documento al editar lo borra al guardar, y se puede deshacer antes', async () => {
    const withDocument = coachQualification({ document: qualificationDocument() });
    updateSpy.mockResolvedValue([withDocument]);
    dropDocumentSpy.mockResolvedValue([{ ...withDocument, document: null }]);
    const wrapper = mountCard([withDocument]);

    await click(button('Editar'));
    await click(button('Quitar'));
    expect(page().textContent).toContain('Se quitará al guardar.');
    await click(button('Deshacer'));
    expect(page().textContent).toContain('uefa-b.pdf');
    await click(button('Quitar'));
    await submit();

    expect(dropDocumentSpy).toHaveBeenCalledWith(withDocument.id);
    expect(emittedList(wrapper)).toEqual([{ ...withDocument, document: null }]);
  });

  it('borrar pide confirmación, avisa de que se va con su documento y deja la lista que devuelve la API', async () => {
    const withDocument = coachQualification({ document: qualificationDocument() });
    const deleteSpy = vi.spyOn(api.coaches, 'deleteQualification').mockResolvedValue([]);
    const wrapper = mountCard([withDocument]);

    await click(button('Editar'));
    await click(button('Borrar'));

    expect(confirmDialog).toHaveBeenCalledWith(expect.objectContaining({ title: 'Borrar «Licencia UEFA B»', danger: true }));
    expect(vi.mocked(confirmDialog).mock.calls[0][0].message).toContain('con su documento');
    expect(deleteSpy).toHaveBeenCalledWith(withDocument.id);
    expect(emittedList(wrapper)).toEqual([]);
    expect(page().textContent).toContain('Todavía no has añadido ninguna');
  });
});

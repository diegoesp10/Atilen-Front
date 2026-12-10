/**
 * Documentos que solo se sirven con la sesión iniciada (los informes de una lesión, el título de un técnico): un enlace
 * normal no manda el token, así que se pide el archivo y se abre en otra pestaña desde memoria, o se descarga con su
 * nombre. La pestaña se abre antes de pedirlo para que el navegador no la tome por una ventana emergente.
 */
export async function openPrivateFile(
  load: () => Promise<Blob>,
  file: { contentType: string; fileName: string },
  download = false,
): Promise<void> {
  const tab = download ? null : window.open('', '_blank');
  try {
    const blob = await load();
    const url = URL.createObjectURL(new Blob([blob], { type: file.contentType }));
    if (tab) {
      tab.location.href = url;
    } else {
      const link = window.document.createElement('a');
      link.href = url;
      link.download = file.fileName;
      link.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (e) {
    tab?.close();
    throw e;
  }
}

/** Lo que admiten los documentos que se suben: PDF o imagen. */
export const DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
export const DOCUMENT_ACCEPT = '.pdf,application/pdf,image/jpeg,image/png,image/webp';

export const documentIcon = (contentType: string) => (contentType === 'application/pdf' ? 'file-pdf' : 'file-image');

const MAX_IMAGE_SIDE = 3000;

/**
 * La foto de un documento hecha con el móvil lleva dentro dónde y cuándo se hizo (EXIF) y suele ocupar varios MB: se
 * vuelve a dibujar en un lienzo, que no copia esos datos, y se reduce si pasa de 3000 px por lado. Un PDF, o una imagen
 * que el navegador no sepa leer, se manda tal cual: el servidor comprueba igual el formato y el tamaño.
 */
export async function withoutImageMetadata(file: File, maxBytes: number): Promise<File> {
  if (!file.type.startsWith('image/') || typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = window.document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, file.type, 0.9));
    // Si el navegador no sabe escribir ese formato devuelve otro (PNG): vale, mientras sea de los admitidos y quepa.
    if (!blob || !DOCUMENT_TYPES.includes(blob.type) || blob.size > maxBytes) return file;
    const extension = blob.type.split('/')[1].replace('jpeg', 'jpg');
    const name = `${file.name.replace(/\.[^.]+$/, '') || 'documento'}.${extension}`;
    return new File([blob], name, { type: blob.type });
  } catch {
    return file;
  }
}

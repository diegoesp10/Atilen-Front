// La descarga de «Tus datos»: el mismo nombre que le pone la API («atilen-mis-datos-aaaa-mm-dd.zip», con la fecha de España).

const spainDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' });

export const myDataFileName = (now: Date) => `atilen-mis-datos-${spainDay.format(now)}.zip`;

/** Guarda en el dispositivo el ZIP que llega de la API. */
export function saveMyData(content: Blob, fileName: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/zip' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

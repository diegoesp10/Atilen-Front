import { serviceWorkerRegistration } from '@/utils/serviceWorker';

// Lo que el service worker guarda para abrir la app sin conexión (public/sw.js, caché «tt-field»): la página de la app y
// los archivos que ha cargado esta pestaña (código, estilos, fuentes e iconos). Ningún dato: el acta va aparte
// (utils/sheetCopies.ts). Se le manda todo lo cargado de este sitio y él elige lo que es de la app.
const ANSWER_WAIT_MS = 20_000;

function loadedFiles(): string[] {
  const urls = new Set<string>();
  const add = (raw: string | null | undefined) => {
    if (!raw) return;
    const url = new URL(raw, location.href);
    if (url.origin === location.origin) urls.add(url.pathname + url.search);
  };
  for (const entry of performance.getEntriesByType('resource')) add(entry.name);
  for (const element of document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src], link[href]'))
    add(element instanceof HTMLScriptElement ? element.src : element.href);
  return [...urls];
}

async function tell(message: { type: string; urls?: string[] }): Promise<boolean> {
  const registration = await serviceWorkerRegistration();
  const worker = registration?.active;
  if (!worker) return false;
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(false), ANSWER_WAIT_MS);
    channel.port1.onmessage = (event: MessageEvent<{ ok?: boolean }>) => {
      clearTimeout(timer);
      resolve(event.data.ok === true);
    };
    worker.postMessage(message, [channel.port2]);
  });
}

/** Guarda la app tal como la tiene cargada esta pestaña para abrirla sin conexión; false si no ha podido (sin conexión). */
export const prepareFieldFiles = () => tell({ type: 'tt-field', urls: loadedFiles() });

/** Sin ninguna acta preparada, los archivos guardados para el campo sobran. */
export const clearFieldFiles = () => tell({ type: 'tt-field-clear' });

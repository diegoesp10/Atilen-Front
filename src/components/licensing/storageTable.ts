// Las tablas de «Espacio de vídeo» (vídeos y jugadas) se adaptan igual al ancho que tienen: con sitio, tabla; más justas,
// letra pequeña; sin sitio, cada fila en una ficha con su etiqueta y el orden en un selector (FitBox elige el paso).

export const storageTableSteps = [[], ['tight'], ['stacked']] as const;

export const storageTable = {
  box: 'group/storage overflow-x-hidden data-[stacked]:overflow-x-auto',
  picker: 'hidden border-b border-slate-100 pb-2 group-data-[stacked]/storage:flex',
  table: 'min-w-full text-sm group-data-[stacked]/storage:block group-data-[tight]/storage:text-xs',
  head: 'text-xs text-slate-500 group-data-[stacked]/storage:hidden',
  th: 'px-2 py-2 text-left first:pl-0 last:pr-0 group-data-[tight]/storage:px-1',
  body: 'divide-y divide-slate-100 group-data-[stacked]/storage:block',
  row: 'align-top group-data-[stacked]/storage:block group-data-[stacked]/storage:py-3',
  td: 'px-2 py-2 first:pl-0 last:pr-0 group-data-[tight]/storage:px-1 group-data-[stacked]/storage:block group-data-[stacked]/storage:px-0 group-data-[stacked]/storage:py-0.5',
  title: 'min-w-[12rem] group-data-[tight]/storage:min-w-[9rem] group-data-[stacked]/storage:min-w-0',
  num: 'text-right group-data-[stacked]/storage:text-left',
  label: 'hidden text-xs text-slate-500 group-data-[stacked]/storage:inline',
  inlineNote: 'group-data-[stacked]/storage:ml-1.5 group-data-[stacked]/storage:inline',
  action: 'whitespace-nowrap text-right group-data-[stacked]/storage:pt-2 group-data-[stacked]/storage:text-left',
} as const;

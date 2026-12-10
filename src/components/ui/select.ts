// Las opciones de SearchSelect, aparte del componente para que las use cualquier módulo .ts.

/** Opción del desplegable: valor, texto, texto secundario y grupo (cabecera) opcionales. */
export interface SelectOption {
  value: string | number;
  label: string;
  hint?: string;
  group?: string;
  disabled?: boolean;
  /** Equipos: escudo junto al nombre (URL o, si no hay, la ruta de la API por id). */
  crest?: string | null;
  /** Jugadores: foto junto al nombre (o sus iniciales). */
  photo?: string | null;
  /** Icono en una casilla de color delante del nombre (el tipo de ejercicio), con las clases de esa casilla. */
  icon?: string;
  iconClass?: string;
}

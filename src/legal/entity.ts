/**
 * Datos del titular de Atilen que aparecen en la política de privacidad y en las condiciones de uso.
 * Los valores entre corchetes son marcadores: hay que rellenarlos con los datos reales (sociedad o persona física,
 * NIF y domicilio) antes de abrir el servicio al público.
 */
export const legalEntity = {
  name: '[Nombre o razón social del titular]',
  nif: '[NIF]',
  address: '[Domicilio completo]',
  /** Correo de contacto general (condiciones de uso e invitaciones a la beta). */
  email: 'info@atilen.com',
  /** Correo para las cuestiones de datos personales y el ejercicio de derechos. */
  privacyEmail: 'privacidad@atilen.com',
  /** Correo de ayuda a los usuarios, también para pedir la baja. */
  supportEmail: 'soporte@atilen.com',
  /** Proveedor de alojamiento (encargado del tratamiento). */
  hosting: '[Proveedor de alojamiento, p. ej. Hetzner Online GmbH (Alemania)]',
  /**
   * Pasarela de pago de las licencias y de los pases (Stripe Checkout y, para los cobros de los clubes, Stripe Connect):
   * encargado del tratamiento de los cobros y responsable propio de lo que la ley le pide a ella. Con quien contrata un
   * negocio en España.
   */
  payments: 'Stripe Payments Europe, Limited (Irlanda)',
  /** Su política de privacidad, que la nuestra enlaza para lo que trata como responsable propio. */
  paymentsPrivacyUrl: 'https://stripe.com/es/privacy',
  /** Almacenamiento de los archivos de vídeo (encargado del tratamiento), con el bucket en la jurisdicción de la UE. */
  videoStorage: 'Cloudflare, Inc. (servicio R2), con los archivos guardados en la Unión Europea',
  /**
   * Envío de los correos de la cuenta, como el enlace para poner una contraseña nueva, y buzón de los correos de contacto
   * (encargado del tratamiento): Zoho Mail, en su centro de datos de la UE (zoho.eu).
   */
  mailer: 'Zoho Corporation B.V. (Países Bajos, servicio Zoho Mail), con los correos guardados en la Unión Europea',
};

/**
 * Avisos de copyright y licencias del software de terceros que lleva la web. Lo genera el build
 * (build/thirdPartyLicenses.ts, mismo nombre de archivo) y lo enlazan las condiciones de uso; no existe en `vite dev`.
 */
export const thirdPartyLicensesUrl = '/licencias-de-terceros.txt';

/** Fecha de la última versión de los textos legales. */
export const legalVersion = '10 de diciembre de 2026';

/** Un valor de `legalEntity` que sigue siendo un marcador por rellenar (va entre corchetes). */
export const isPlaceholder = (value: string) => value.trimStart().startsWith('[');

/**
 * Quién firma el «©» del pie: el titular de los textos legales. Mientras su nombre siga siendo un marcador, la marca del
 * servicio, para no enseñar el corchete al pie de todas las páginas.
 */
export const copyrightHolderOf = (name: string) => (isPlaceholder(name) ? 'Atilen' : name.trim());
export const copyrightHolder = copyrightHolderOf(legalEntity.name);

/** Unos datos que se toman de una fuente y para qué los usa Atilen. */
export interface DataSourceUse {
  data: string;
  purpose: string;
}

/**
 * Qué da una fuente: `competition`, la competición (ligas, partidos, actas, árbitros, sanciones), que trae datos de
 * jugadores, técnicos y árbitros y por eso la cita también la privacidad; `places`, dónde están los campos.
 */
export type DataSourceKind = 'competition' | 'places';

/** Licencia de unos datos abiertos que obliga a citarla junto a la fuente. */
export interface DataSourceLicence {
  name: string;
  url: string;
}

/**
 * Una web pública de la que Atilen lee datos. La lista la usan los textos legales (con el resumen `what`) y la página
 * «Fuentes de datos» (con `uses` y `limits`): una federación nueva es una entrada más aquí.
 */
export interface DataSource {
  /** Identificador estable: clave de la lista y ancla de su apartado en la página de fuentes. */
  id: string;
  kind: DataSourceKind;
  /** La web, como se escribe en la barra de direcciones. */
  site: string;
  /** Quién la publica. */
  publisher: string;
  url: string;
  /** Territorio que cubre. */
  territory: string;
  /** Resumen en una frase, en minúscula y sin punto final, para los textos legales. */
  what: string;
  /** Qué se toma de ella y para qué, dato a dato. */
  uses: readonly DataSourceUse[];
  /** Lo que de ella no se toma o se toma con límite. */
  limits: readonly string[];
  licence?: DataSourceLicence;
}

/**
 * Atribución de OpenStreetMap (ODbL): el texto «OpenStreetMap» enlazado a esta página, que da el origen y la licencia
 * de sus datos. Va en la página de fuentes y allí donde se enseña la ubicación de un campo.
 */
export const openStreetMapCopyrightUrl = 'https://www.openstreetmap.org/copyright';

/** Fuentes públicas de datos que usa la plataforma, con atribución. */
export const dataSources: readonly DataSource[] = [
  {
    id: 'futbolasturiano',
    kind: 'competition',
    site: 'futbolasturiano.es',
    publisher: 'FútbolAsturiano, diario independiente digital del fútbol asturiano',
    url: 'https://www.futbolasturiano.es',
    territory: 'Asturias',
    what: 'calendarios, resultados, clasificaciones, plantillas publicadas y escudos de los equipos, con su autorización, y el equipo arbitral de cada partido cuando lo publica; de sus crónicas de los partidos solo se lee si cuentan que un jugador se lesionó',
    uses: [
      { data: 'Ligas y temporadas', purpose: 'Saber qué ligas se juegan en cada temporada, con su categoría y su grupo.' },
      { data: 'Equipos y sus escudos', purpose: 'La ficha pública de cada equipo, con un enlace a su página en esa web, y su escudo en toda la app.' },
      { data: 'Partidos: fecha, hora, campo, si se están jugando y su resultado', purpose: 'El calendario y las jornadas de cada liga, los resultados, el previsor y la agenda de cada plantilla.' },
      { data: 'Clasificaciones, con los puestos que marca (ascenso, promoción, descenso…)', purpose: 'La clasificación de cada liga con sus plazas reales.' },
      { data: 'Plantillas publicadas: nombre y posición de cada jugador', purpose: 'Las plantillas de la ficha de cada equipo, las fichas con las que empieza la plantilla de un equipo en Atilen y la posición que se propone al traer las fichas de la federación.' },
      { data: 'Equipo arbitral de cada partido', purpose: 'Completar los árbitros de un partido cuando el acta de la federación no los trae; si los trae, mandan los del acta.' },
      { data: 'Crónicas de los partidos', purpose: 'Avisar al club y a su cuerpo técnico de una posible lesión de uno de sus jugadores, que deciden si la registran o la descartan.' },
    ],
    limits: [
      'El dorsal que publica para cada jugador no se guarda: el de cada partido sale del acta oficial.',
      'De cada crónica solo se guardan las frases que cuentan una lesión, nunca el texto entero.',
    ],
  },
  {
    id: 'asturfutbol',
    kind: 'competition',
    site: 'asturfutbol.es',
    publisher: 'Real Federación de Fútbol del Principado de Asturias',
    url: 'https://www.asturfutbol.es',
    territory: 'Asturias',
    what: 'actas oficiales de los partidos (alineaciones, sustituciones, goles, tarjetas, árbitros y cuerpo técnico), el árbitro designado para los próximos partidos, sanciones del comité de competición a jugadores y cuerpos técnicos y, cuando el cuerpo técnico de una plantilla lo pide, los nombres de los jugadores con ficha en su equipo',
    uses: [
      { data: 'Actas oficiales: alineaciones con el dorsal del partido, sustituciones, goles, tarjetas, árbitros y cuerpo técnico', purpose: 'El acta pública de cada partido y el cuerpo técnico de cada equipo; compararla con el acta interna del club y llevarle lo que no se apunta a mano: el dorsal con el que jugó cada uno y los goles que encajó su equipo con él en el campo, que cuentan en su nota.' },
      { data: 'Árbitros designados para los próximos partidos', purpose: 'Saber quién arbitra un partido antes de jugarse; se vuelve a mirar hasta el día del partido, por si cambia.' },
      { data: 'Sanciones del comité de competición a jugadores y cuerpos técnicos', purpose: 'Saber quién está sancionado: se avisa al jugador, a su cuerpo técnico y a su club, y no se le puede convocar mientras la cumple.' },
      { data: 'Jugadores con ficha en cada equipo: solo su nombre', purpose: 'Cuando el cuerpo técnico de una plantilla lo pide, enseñarle las fichas de su equipo que no están en ella para que elija cuáles añadir y con qué posición; solo se guardan las que añade.' },
    ],
    limits: [
      'Las actas solo se piden para los partidos de los equipos que tienen plantilla en Atilen o que alguien abre.',
      'No se descargan imágenes ni la ficha de cada jugador con sus estadísticas: de cada equipo se enlaza su página en la federación y su lista de jugadores solo se lee cuando su cuerpo técnico lo pide.',
      'La lista de jugadores de un equipo se lee como mucho una vez por hora, aunque se pida más, y con las mismas pausas que las actas para no cargar la web de la federación.',
    ],
  },
  {
    id: 'openstreetmap',
    kind: 'places',
    site: 'openstreetmap.org',
    publisher: 'OpenStreetMap, el mapa abierto que mantienen sus colaboradores',
    url: 'https://www.openstreetmap.org',
    territory: 'Asturias',
    what: 'la dirección y el punto exacto en el mapa de los campos de fútbol de Asturias',
    uses: [
      { data: 'Dirección y localidad de cada campo de fútbol', purpose: 'Enseñarlas junto al nombre del campo cuando el cuerpo técnico elige dónde cita a los convocados y en la convocatoria de cada jugador.' },
      { data: 'Punto exacto de cada campo en el mapa', purpose: 'Que «Ver en el mapa» abra el campo justo en su sitio, en Google Maps; sin él, el mapa busca el campo por su nombre.' },
    ],
    limits: [
      'Las búsquedas las hace el servidor de Atilen, una vez al día, y solo con el nombre del campo tal como sale en los partidos: OpenStreetMap no recibe nada de las cuentas, los jugadores ni los clubes.',
      'Solo vale un campo o recinto deportivo con ese nombre dentro de Asturias; si no aparece, se vuelve a buscar al mes, como mucho tres veces.',
      'Las búsquedas van de una en una y como mucho 4 por minuto, como pide la política de uso de su servidor público, y lo encontrado se guarda para no volver a buscarlo.',
      'Las ubicaciones guardadas solo sirven para enseñar dónde está cada campo: no se reparten ni se ofrecen en bloque a nadie.',
    ],
    licence: { name: 'Open Database License (ODbL)', url: openStreetMapCopyrightUrl },
  },
];

/** Las que traen datos de la competición (y de las personas que juegan, entrenan o arbitran en ella). */
export const competitionSources = dataSources.filter((source) => source.kind === 'competition');
/** Las que dicen dónde están los campos. */
export const placeSources = dataSources.filter((source) => source.kind === 'places');

/** Nombre de una fuente con su web, como se cita en los textos legales. */
export const dataSourceLabel = (source: DataSource) => `${source.publisher} (${source.site})`;

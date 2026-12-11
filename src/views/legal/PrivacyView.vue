<script setup lang="ts">
import LegalPage from '@/components/legal/LegalPage.vue';
import MailLink from '@/components/legal/MailLink.vue';
import { competitionSources, dataSourceLabel, legalEntity } from '@/legal/entity';
</script>

<template>
  <LegalPage title="Política de privacidad" subtitle="Cómo trata Atilen los datos personales, conforme al Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 (LOPDGDD).">
    <section>
      <h2>1. Responsable del tratamiento</h2>
      <p>
        <strong>{{ legalEntity.name }}</strong>, NIF {{ legalEntity.nif }}, con domicilio en {{ legalEntity.address }}
        (en adelante, «Atilen»). Contacto para cualquier cuestión sobre datos personales:
        <MailLink :email="legalEntity.privacyEmail" />.
      </p>
    </section>

    <section>
      <h2>2. Qué es Atilen y a quién se refieren los datos</h2>
      <p>
        Atilen es una plataforma de gestión de clubes de fútbol de categoría absoluta (amateur, regional y nacional) en
        la que los <strong>clubes</strong> dan de alta a sus equipos y a su cuerpo técnico y llevan su taquilla, sus pases de
        partido y la nota a los árbitros de sus partidos, el <strong>cuerpo técnico</strong> lleva la
        plantilla (actas internas de cada partido, vídeos, lesiones, entrenamientos, asistencia y convocatorias), la plataforma
        compara el acta interna con la oficial de la federación y calcula estadísticas, y cada <strong>jugador</strong> consulta
        sus números, sus entrenamientos y sus convocatorias. Los jugadores y el cuerpo técnico también pueden darse de alta
        <strong>sin club</strong> para seguir equipos y jugadores y, el cuerpo técnico, llevar su propia biblioteca de ejercicios
        y su planificación. Tratamos datos de las personas que crean una cuenta y también de
        personas que no la tienen: jugadores que figuran en las plantillas y en las actas, jugadores a prueba, técnicos
        nombrados por su club, y árbitros y miembros del cuerpo técnico que aparecen en las actas oficiales.
      </p>
    </section>

    <section>
      <h2>3. Datos que tratamos, de dónde salen y para qué</h2>
      <table>
        <thead>
          <tr><th>Datos</th><th>Origen</th><th>Finalidad</th><th>Base jurídica</th></tr>
        </thead>
        <tbody>
          <tr>
            <td data-label="Datos"><strong>Cuenta</strong>: correo electrónico, contraseña (guardada con un resumen irreversible), nombre y apellidos o nombre del club, tipo de cuenta; en clubes, la web y las redes sociales que pone en su perfil, si las pone; en jugadores, posición y, si se indica, fecha de nacimiento; los avisos que recibe en la plataforma y los correos que le mandamos sobre su cuenta (el enlace para verificarla, el enlace para poner una contraseña nueva y el aviso de que ha cambiado) y desde cuándo está verificada.</td>
            <td data-label="Origen">El propio usuario al darse de alta; los avisos los genera la plataforma.</td>
            <td data-label="Finalidad">Crear y gestionar la cuenta, identificar al usuario, comprobar que es mayor de edad, verificar la cuenta con el enlace que le mandamos a su correo al darse de alta, mostrarle sus plantillas, estadísticas y avisos, mandarle a su correo un enlace para poner una contraseña nueva cuando lo pide y avisarle de cada cambio de contraseña.</td>
            <td data-label="Base jurídica">Ejecución del contrato (art. 6.1.b RGPD).</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Nombramientos</strong>: nombre del técnico, correo opcional, función, equipo, temporada y fechas de validez; código de acceso; historial de equipos del técnico.</td>
            <td data-label="Origen">El club que nombra al técnico.</td>
            <td data-label="Finalidad">Que solo el cuerpo técnico autorizado por el club gestione la plantilla de su equipo durante la temporada, y mostrar en el perfil del técnico los equipos que ha entrenado.</td>
            <td data-label="Base jurídica">Ejecución del contrato con el club e interés legítimo del técnico y del club (art. 6.1.b y f).</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Titulaciones del cuerpo técnico</strong>: tipo (título de entrenador, estudios oficiales, máster o posgrado, curso u otra), nombre del título, dónde y cuándo se obtuvo, si se está cursando, detalles que añada el técnico y, si lo sube, el documento que la acredita (PDF o imagen, que puede llevar su DNI y su fecha de nacimiento; de las fotos se quitan en el navegador los datos de la cámara y del lugar antes de subirlas); si cada una es pública y si enseña su documento.</td>
            <td data-label="Origen">El propio técnico. Atilen no las comprueba.</td>
            <td data-label="Finalidad">Mostrarlas en su perfil como un currículum deportivo: a él siempre, y a cualquier cuenta con sesión solo las que haga públicas, con su documento solo si elige enseñarlo.</td>
            <td data-label="Base jurídica">Consentimiento del técnico (art. 6.1.a RGPD), que da al hacer pública cada una y retira cuando quiera haciéndola privada o borrándola; las privadas, ejecución del contrato (art. 6.1.b).</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Fichas y actas internas</strong>: nombre, posición y foto de cada jugador (si la suben; el recorte de la figura se hace en el propio navegador); por partido, dorsal (el del acta oficial), minutos, titularidad, goles, asistencias, tiros, pases, entradas, intercepciones, despejes, paradas, faltas, pérdidas, recuperaciones, tarjetas y observaciones del técnico.</td>
            <td data-label="Origen">El club y su cuerpo técnico; las fichas pueden importarse de la plantilla publicada o de la lista de jugadores con ficha en la federación, de las fuentes públicas indicadas abajo (solo las que elige el cuerpo técnico); el jugador puede sugerir correcciones de su línea.</td>
            <td data-label="Finalidad">Llevar el acta interna del equipo y calcular estadísticas individuales y colectivas.</td>
            <td data-label="Base jurídica">Ejecución del contrato con el club y su cuerpo técnico; respecto de los jugadores, interés legítimo del club en analizar el rendimiento deportivo de su propia plantilla (art. 6.1.f), ponderado con la privacidad por defecto del apartado 7.</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Entrenamientos y convocatorias</strong>: sesiones y ejercicios; asistencia de cada jugador (vino, faltó, avisó), si contestó él mismo que iba o que no podría ir y cuándo, y el motivo de la falta; jugadores a prueba (nombre y notas); convocatorias: quién va, la cita, la firma del jugador y cuándo le llegó y la abrió.</td>
            <td data-label="Origen">El club y su cuerpo técnico; el jugador, al avisar de una falta o firmar; la llegada y la apertura, automáticamente.</td>
            <td data-label="Finalidad">Organizar los entrenamientos y los partidos del equipo y saber con quién se cuenta.</td>
            <td data-label="Base jurídica">Ejecución del contrato con el club y con el jugador que tiene cuenta; interés legítimo del club respecto de quien no la tiene (art. 6.1.b y f).</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Lesiones</strong> (datos de salud): tipo de lesión y dónde fue en el cuerpo (el músculo, el hueso, el tendón, el ligamento, la articulación o la zona, con el lado), su grado y cómo se produjo (con contacto, sin contacto o por sobrecarga), fecha del parte y cuándo se registró, días de baja, vuelta prevista (la de entonces y la actual), alta y recaídas, motivo, dónde se lesionó (el partido o el entrenamiento de su equipo, con su día) y documentos médicos (radiografías, informes). Además, las <strong>posibles lesiones</strong> que cuenta la crónica pública de un partido: la frase que lo cuenta, el minuto en que el jugador dejó el campo según el acta oficial y el enlace a la crónica.</td>
            <td data-label="Origen">El club y su cuerpo técnico. Las posibles lesiones, de las crónicas que publica FútbolAsturiano (futbolasturiano.es) después de cada partido, cruzadas con el acta oficial para saber de qué jugador hablan.</td>
            <td data-label="Finalidad">Saber quién está disponible (un lesionado no entrena ni va convocado), cuándo y dónde se lesionó (en qué partido o entrenamiento), seguir su recuperación (también cuando sigue lesionado al cambiar de temporada) y conservar en su ficha el historial de lesiones superadas (los días reales del parte al alta frente a los previstos), para que el club conozca lo que tardan en recuperarse sus jugadores. Las posibles lesiones solo sirven para avisar al club y a su cuerpo técnico de que quizá tengan que registrar una: no cuentan como lesión (ni en las convocatorias ni en las estadísticas) hasta que la registran, y si no fue así, la descartan.</td>
            <td data-label="Base jurídica">Consentimiento explícito del jugador (art. 9.2.a RGPD), que el club o su cuerpo técnico deben recabar antes de anotar la lesión o subir sus documentos. Se puede retirar en cualquier momento (apartado 10). Una posible lesión de la crónica no se registra como lesión sin ese consentimiento: hasta entonces es solo un aviso al club con lo que la crónica ya ha publicado, y se borra a los 60 días (apartado 11).</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Sanciones de liga</strong>: las amarillas del ciclo que lleva cada jugador (de qué jornadas son y cuáles no cuentan); si un jugador o alguien del cuerpo técnico llega apercibido (cuatro amarillas en el ciclo) o sancionado al próximo partido y por qué (5.ª amarilla, doble amarilla, roja directa o la sanción del comité de competición, con sus partidos o, al cuerpo técnico, sus días de inhabilitación, y su motivo); las tarjetas de la temporada del cuerpo técnico; el aviso que recibe el jugador, su cuerpo técnico y su club.</td>
            <td data-label="Origen">Se calculan con las tarjetas de las actas (la oficial cerrada y, mientras no llega, la interna) y con las resoluciones que publica el comité de competición en la web de la federación.</td>
            <td data-label="Finalidad">Que el cuerpo técnico no convoque ni alinee a un sancionado, que la plantilla vea quién llega apercibido o sancionado al próximo partido y que el jugador, su cuerpo técnico y su club sepan cuántos partidos le han caído; del cuerpo técnico, mostrar sus tarjetas y si puede estar en el banquillo del próximo partido (apartado 6).</td>
            <td data-label="Base jurídica">Ejecución del contrato con el club e interés legítimo en cumplir las normas de la competición (art. 6.1.b y f).</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Cambios de horario</strong>: por partido, cada propuesta de fecha y hora, los mensajes entre los dos clubes, las decisiones (aceptar, rechazar, retirar o anular) y quién hizo cada cosa (el club o el técnico, con su nombre y su función); con acuerdo, cuándo y a qué dirección de la federación se mandó o que un club lo presentó él.</td>
            <td data-label="Origen">La cuenta del club y los técnicos con licencia de los dos equipos del partido; que el calendario de la liga lo recoja, de la fuente pública indicada abajo.</td>
            <td data-label="Finalidad">Que los dos equipos acuerden otra fecha y hora para un partido y que, con acuerdo, se pida a la federación que lo cambie en el calendario. A la federación se le manda el partido, las dos fechas, quién lo propuso y quién lo aceptó (nombre y función o club, con la fecha) y los correos de las cuentas de los dos clubes para que pueda responderles; los mensajes entre los clubes nunca se le mandan.</td>
            <td data-label="Base jurídica">Ejecución del contrato con los clubes y su cuerpo técnico (art. 6.1.b) e interés legítimo de los dos clubes en tramitar el cambio ante la federación que organiza la competición (art. 6.1.f).</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Datos deportivos de fuentes públicas</strong>: calendarios, resultados, clasificaciones, plantillas publicadas (nombre y posición), los jugadores con ficha en cada equipo (solo el nombre, cuando su cuerpo técnico lo pide), actas oficiales (alineaciones con el dorsal de cada partido, minutos, goles, tarjetas, árbitros y cuerpo técnico, también con las tarjetas que le enseña el árbitro), el árbitro designado para cada uno de los próximos partidos (de la página de la jornada de la federación) y sanciones del comité de competición a jugadores y al cuerpo técnico (nombre, equipo, motivo y partidos de suspensión o días de inhabilitación).</td>
            <td data-label="Origen">
              <span v-for="(source, index) in competitionSources" :key="source.id">
                <a :href="source.url" target="_blank" rel="noopener">{{ dataSourceLabel(source) }}</a> ({{ source.what }})<span v-if="index < competitionSources.length - 1">; </span>
              </span>. El detalle de cada una, en <RouterLink to="/fuentes-de-datos">Fuentes de datos</RouterLink>.
            </td>
            <td data-label="Finalidad">Mostrar la competición, el cuerpo técnico de cada equipo, los árbitros de cada categoría y el equipo arbitral de cada partido (también el designado antes de jugarse), localizar el acta oficial de cada partido y compararla con el acta interna, y saber qué jugadores y técnicos de cada equipo están sancionados.</td>
            <td data-label="Base jurídica">Interés legítimo (art. 6.1.f): son datos deportivos ya publicados por las propias entidades que organizan o informan de la competición, y su reutilización no afecta a la esfera privada de los deportistas más allá de esa publicación.</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Notas a los árbitros</strong>: la nota de 0 a 10 o «no votado», el comentario, el partido y quién la puso (el club o el técnico, con su función), y las jugadas que adjunta: el tramo recortado del vídeo del partido (con las imágenes y las voces de quienes aparecen) y una imagen fija de él, si muestra un acierto o un error, la decisión, el minuto y su explicación.</td>
            <td data-label="Origen">El club y su cuerpo técnico; las jugadas, del vídeo de ese partido que subió su equipo.</td>
            <td data-label="Finalidad">La valoración pública del arbitraje por los equipos que lo han tenido, con las jugadas que la respaldan.</td>
            <td data-label="Base jurídica">Interés legítimo (art. 6.1.f) y libertad de expresión, con los comentarios y las jugadas moderados (apartado 6); respecto de quienes aparecen en una jugada, la misma que el vídeo del que sale, que quien la adjunta garantiza poder difundir.</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Nota calculada</strong> de cada línea del acta.</td>
            <td data-label="Origen">Se calcula a partir de los datos del acta interna y del resultado.</td>
            <td data-label="Finalidad">Resumir el rendimiento en un partido (apartado 5).</td>
            <td data-label="Base jurídica">Interés legítimo (art. 6.1.f).</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Vídeos de partidos y su análisis</strong>: imágenes y voces de las personas que aparecen; quién lo subió, cuándo y lo que ocupa (el archivo se guarda con el nombre del partido, los dos equipos y la fecha, y no con el nombre que tenía); del análisis, la posición de cada jugador en el campo, el color de su camiseta, su dorsal, una imagen de cada jugador de la propuesta (de los dos equipos) sacada del propio vídeo, las acciones propuestas con el segundo del vídeo en que pasó cada una y con qué versión del analizador se hizo.</td>
            <td data-label="Origen">El cuerpo técnico que lo sube; el análisis lo hace la plataforma. Antes de subirlo, tu navegador lee en tu equipo el formato, la imagen, la duración y lo que ocupa para decirte si es apto: el archivo no se envía hasta que pulsas «Subir vídeo».</td>
            <td data-label="Finalidad">Alojar el vídeo, mostrarlo a quien tiene acceso (también en el momento de cada acción propuesta), contarlo en el espacio de vídeo de su equipo y proponer acciones para el acta interna, que el cuerpo técnico revisa antes de guardarlas; la imagen de cada jugador le sirve para saber quién es.</td>
            <td data-label="Base jurídica">Ejecución del contrato con quien lo sube; respecto de las personas que aparecen, el consentimiento o la base que haya obtenido el club. El análisis no usa reconocimiento facial: identifica a cada jugador por su dorsal y el acta oficial y, cuando no se le ve el número, por su aspecto en la imagen (la equipación y la figura), comparado solo con los momentos de ese mismo partido en los que sí se le leyó. Esa comparación se hace durante el análisis y no se guarda ni se usa para nada más.</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Visualizaciones de los vídeos</strong>: qué cuentas han visto cada vídeo de partido, la primera y la última vez, cuántas veces y si lo vieron con un pase.</td>
            <td data-label="Origen">Automático, cuando alguien lleva unos segundos reproduciendo el vídeo dentro de la plataforma (abrirlo no cuenta).</td>
            <td data-label="Finalidad">Que todos los que pueden ver el vídeo sepan cuántas personas lo han visto, y que quien lo subió y el club del equipo sepan quién lo ha visto, cuándo y cuántas veces (apartado 7).</td>
            <td data-label="Base jurídica">Interés legítimo (art. 6.1.f) de quien comparte un vídeo privado y de su club en saber quién, de los que tienen acceso, lo ha visto. Solo se apunta lo que se ve dentro de la plataforma y no se usa para nada más.</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Jugadas destacadas</strong>: el tramo recortado del vídeo del partido (con las imágenes y las voces de quienes aparecen) y una imagen fija de él; su título, su tipo, sus protagonistas (jugadores de la plantilla), de qué partido es, quién la guardó, si se la mandaron, quién, y si la cubre el club.</td>
            <td data-label="Origen">Quien la recorta del vídeo de su partido (el cuerpo técnico o un jugador de la plantilla) o, en la de un jugador, el cuerpo técnico que se la manda.</td>
            <td data-label="Finalidad">Guardarla en la biblioteca de su cuenta para verla cuando quiera, mandarla a jugadores de la plantilla con un aviso, contarla en las que el club le cubre y en su espacio de vídeo, avisar al jugador cuando al dejar el club pasan a su cuenta, que la cuenta del club vea las de sus jugadores que salen de sus vídeos y, en su espacio de vídeo, cada una que lo ocupa, con lo que ocupa y cuántas cuentas la tienen.</td>
            <td data-label="Base jurídica">Ejecución del contrato con quien la guarda; respecto de las personas que aparecen, la misma que el vídeo del que sale. Que el club vea las de sus jugadores y las que ocupan su espacio: interés legítimo (art. 6.1.f) del club, porque salen de sus vídeos, que ya puede ver enteros, y las cubre su licencia y su espacio.</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Herramientas propias</strong> de las cuentas de jugador y de cuerpo técnico, con club o sin él: los equipos y los jugadores que sigue, con la nota que les pone; del cuerpo técnico, su biblioteca de ejercicios y sus sesiones planificadas (día, hora, lugar, ejercicios y notas); su licencia individual (la prueba, el plan y la renovación).</td>
            <td data-label="Origen">El propio usuario.</td>
            <td data-label="Finalidad">Mostrarle lo que sigue (los próximos partidos y los números públicos según las actas oficiales), darle sus herramientas de trabajo y gestionar su licencia individual. Seguir a alguien no le avisa ni le dice quién le sigue.</td>
            <td data-label="Base jurídica">Ejecución del contrato (art. 6.1.b); respecto del jugador seguido, interés legítimo de quien le sigue en anotar su rendimiento deportivo público (art. 6.1.f). La nota debe limitarse al juego.</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Licencias y pases</strong>: importe, fecha y referencia del pago (de la licencia del club, con sus técnicos y sus ampliaciones del espacio de vídeo, o de la individual de un jugador o de un técnico); cuenta que canjea cada pase y, si se lo mandan a una cuenta concreta, a cuál y con qué nombre; del club, su saldo con los pases, cada cobro a su cuenta bancaria (importe, fecha, estado y referencia) y los cuatro últimos dígitos de esa cuenta. Los datos de la tarjeta, y los datos fiscales y el número de cuenta del club, los trata exclusivamente la pasarela de pago.</td>
            <td data-label="Origen">El club o el usuario que paga; el estado de la cuenta de cobro del club y de cada cobro, la pasarela de pago.</td>
            <td data-label="Finalidad">Prestar lo contratado, repartir el importe de los pases con el club y pagarle su parte, facturar y cumplir obligaciones fiscales.</td>
            <td data-label="Base jurídica">Ejecución del contrato y obligación legal (art. 6.1.b y c).</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Taquilla de los partidos en casa</strong>: por partido, cuántas personas asistieron, cada tipo de entrada con su precio y las vendidas, y unas notas libres del club; de los partidos que añade el club (amistosos, copa, torneos...), el tipo, el rival o el nombre, el día, la hora y el campo; en la taquilla en directo, cada entrada apuntada con su hora y un identificador aleatorio del móvil que la apuntó (para distinguir las puertas y no contar nada dos veces), y el enlace de la puerta. No recoge quién compró, quién asistió ni quién cobra con el enlace.</td>
            <td data-label="Origen">El club y quien cobra en la puerta con el enlace que le da el club.</td>
            <td data-label="Finalidad">Que el club lleve, consulte y exporte la asistencia y la recaudación de sus partidos, también apuntándolas en directo desde uno o varios móviles.</td>
            <td data-label="Base jurídica">Ejecución del contrato con el club (art. 6.1.b).</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Analítica propia</strong>: páginas vistas, búsquedas y botones pulsados, con un identificador aleatorio y sin la IP.</td>
            <td data-label="Origen">Tu navegador, solo si lo aceptas.</td>
            <td data-label="Finalidad">Saber qué partes de la web se usan para mejorarla.</td>
            <td data-label="Base jurídica">Consentimiento (art. 6.1.a), que puedes retirar en la política de cookies.</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Notificaciones</strong> (solo si las activas): la suscripción de cada navegador a su servicio de notificaciones (una dirección de ese servicio y las claves para cifrarlas), el nombre del dispositivo (navegador y sistema, como «Chrome en Android»), cuándo se activaron y cuándo llegó la última, y los tipos de aviso que has silenciado.</td>
            <td data-label="Origen">Tu navegador, al activarlas con su permiso.</td>
            <td data-label="Finalidad">Mandarte como notificación, en los dispositivos que elijas, los avisos que te llegan a la campanita.</td>
            <td data-label="Base jurídica">Consentimiento (art. 6.1.a), que das al activarlas y retiras al desactivarlas.</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Entrar con huella o cara</strong> (solo si añades un dispositivo): de cada uno, su clave pública (la privada no sale nunca de él), su identificador, el nombre que le pones, cuándo lo añadiste, un contador de usos, si está sincronizado con tu cuenta del sistema o de tu gestor de contraseñas y lo que dice el navegador al añadirlo sobre cómo se conecta. No recibimos ni guardamos tu huella, tu cara ni ningún otro dato biométrico: los comprueba tu dispositivo, que solo nos manda una firma.</td>
            <td data-label="Origen">Tu dispositivo, al añadirlo en tu configuración con tu contraseña.</td>
            <td data-label="Finalidad">Dejarte entrar sin escribir la contraseña, comprobando la firma de tu dispositivo, y avisarte por correo cada vez que se añade uno.</td>
            <td data-label="Base jurídica">Ejecución del contrato (art. 6.1.b), a petición tuya: es opcional y la contraseña sigue valiendo siempre.</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Datos técnicos</strong>: dirección IP, navegador y páginas solicitadas, en los registros del servidor.</td>
            <td data-label="Origen">Automático al usar el servicio.</td>
            <td data-label="Finalidad">Seguridad, detección de abusos y resolución de incidencias.</td>
            <td data-label="Base jurídica">Interés legítimo (art. 6.1.f).</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Registro de actividad</strong>: las acciones delicadas (cambios de contraseña, dispositivos para entrar con huella o cara añadidos y quitados, y descargas de los datos de la cuenta; altas, renovaciones, cobros y cambios de las licencias; pases dados, retirados y canjeados, sus precios y los cobros del club; nombramientos de técnicos y equipos del club; bajas de cuentas; accesos y cambios de la administración), con quién las hizo, cuándo, en qué club y un resumen. No guarda lo que se escribe en los formularios.</td>
            <td data-label="Origen">Automático al hacer cada una de esas acciones.</td>
            <td data-label="Finalidad">Poder demostrar qué se hizo y quién lo hizo, resolver reclamaciones e investigar un uso indebido de una cuenta o de la administración. Solo lo ve la administración.</td>
            <td data-label="Base jurídica">Interés legítimo (art. 6.1.f) y, en lo que acredita una compra o una baja, obligación legal (art. 6.1.c).</td>
          </tr>
          <tr>
            <td data-label="Datos"><strong>Solicitud de piloto</strong>: el club, tu nombre y tu cargo en él, tu correo, tu teléfono si lo das, los equipos que lo usarían y lo que nos escribas.</td>
            <td data-label="Origen">Tú, en el formulario «Pedir el piloto».</td>
            <td data-label="Finalidad">Contestarte y, si encaja, mandarte la invitación para dar de alta el club. Solo lo ve la administración, que recibe un aviso por correo con la solicitud.</td>
            <td data-label="Base jurídica">Medidas precontractuales a petición tuya (art. 6.1.b).</td>
          </tr>
        </tbody>
      </table>
      <p>
        La única categoría especial de datos que se trata son los de salud de las lesiones, con las garantías de este apartado y
        del 7. Las observaciones del acta, los motivos de las faltas y las notas de los jugadores a prueba deben limitarse al
        juego: no deben incluir datos de salud (para eso está la lesión) ni valoraciones ajenas al rendimiento deportivo.
      </p>
    </section>

    <section>
      <h2>4. Datos que no nos ha facilitado el interesado</h2>
      <p>
        Cuando tratamos datos de una persona que no los ha introducido ella misma (jugadores de una plantilla, jugadores a
        prueba, técnicos nombrados, personas que figuran en las actas oficiales o de las que una crónica cuenta que se
        lesionaron), la información que exige el artículo 14 del
        RGPD se proporciona mediante esta política. Dado el número de personas y que no disponemos de sus datos de contacto,
        informar individualmente supondría un esfuerzo desproporcionado; los clubes y el cuerpo técnico se comprometen a
        informar a sus jugadores de que usan Atilen. Cualquier persona puede ejercer en todo momento los derechos del
        apartado 10, en particular el de <strong>oposición</strong>, sin necesidad de tener cuenta.
      </p>
    </section>

    <section>
      <h2>5. La nota calculada</h2>
      <p>
        La nota de cada jugador en un partido no la pone ninguna persona: se calcula con una fórmula fija a partir de los
        datos del acta (minutos, goles, asistencias, tiros, pases, acciones defensivas, paradas, tarjetas y los goles
        encajados con él en el campo), de la posición del jugador y del resultado, en una escala de 3,0 a 10,0. Es una
        síntesis orientativa, no produce efectos jurídicos ni decisiones automatizadas en el sentido del artículo 22 del RGPD,
        y la fórmula se explica en la propia pantalla del acta. El jugador puede oponerse a su cálculo (apartado 10).
      </p>
    </section>

    <section>
      <h2>6. Sanciones y notas a los árbitros</h2>
      <ul>
        <li>Las <strong>sanciones de liga</strong> aplican la regla de la competición (la 5.ª amarilla, la 10.ª… y cada expulsión cuestan el siguiente partido de liga) a las tarjetas de las actas. Las de los jugadores (también quién llega apercibido) las ve la plantilla (su club, su cuerpo técnico y sus jugadores vinculados) y no se publican fuera de ella. Las del cuerpo técnico (sus tarjetas de la temporada y si llega apercibido o sancionado al próximo partido) se calculan solo con las actas oficiales cerradas y las resoluciones del comité, que ya son públicas, y salen en la ficha pública del equipo y en el perfil del técnico. No sustituyen a las resoluciones del comité de competición, que prevalecen.</li>
        <li>Las <strong>notas a los árbitros</strong> son públicas en la ficha de cada árbitro, con el nombre del club o del técnico que las puso. Los comentarios se filtran con una lista de palabras prohibidas y la administración retira los que no respetan las normas de uso. El árbitro puede oponerse a un comentario concreto (apartado 10).</li>
        <li>Las <strong>jugadas</strong> que un equipo adjunta a su nota (aciertos o errores del árbitro, recortados del vídeo de ese partido que subió el equipo) se ven también en público con la nota, sin cuenta: son la única parte de un vídeo que sale de la plataforma. Sus explicaciones pasan por la misma lista de palabras prohibidas, la administración retira las que no respetan las normas (se conservan, pero ya no se ven) y cualquiera que aparezca en una, como el árbitro, puede oponerse a que se muestre (apartado 10).</li>
      </ul>
    </section>

    <section>
      <h2>7. Quién ve qué: privacidad por defecto</h2>
      <ul>
        <li>Las <strong>titulaciones</strong> de cada técnico son privadas hasta que él hace pública cada una; las públicas salen en su perfil para cualquier cuenta con sesión (nunca sin sesión ni a buscadores), y su documento solo si elige enseñarlo. Una titulación privada, o un documento que no enseña, responde a los demás como si no existiera. El documento se guarda fuera de cualquier carpeta pública y se sirve sin guardarlo en la caché del navegador.</li>
        <li>Cada plantilla es <strong>privada</strong>: sus actas internas, notas, estadísticas, vídeos, entrenamientos, asistencia, convocatorias y lesiones solo los ven su club, su cuerpo técnico vigente y los jugadores vinculados a ella, cada uno en lo que le corresponde.</li>
        <li>En cada <strong>entrenamiento</strong>, quién va, quién falta y por qué, y quién ha contestado, solo lo ven el club y el cuerpo técnico. Cada jugador ve su propia respuesta y, de sus compañeros, solo cuántos han contestado, cuántos van, cuántos están lesionados y cuántos vienen a prueba, sin nombres.</li>
        <li>Las cuentas <strong>sin club</strong> no ven nada interno de ninguna plantilla (actas internas, vídeos, entrenamientos, convocatorias ni lesiones) salvo con un pase; de lo que siguen, solo ven lo público. Las notas del seguimiento, la biblioteca de ejercicios y la planificación propias solo las ve quien las crea: ni el equipo o el jugador seguido, ni su club, ni el club en el que entre después.</li>
        <li>Las <strong>posibles lesiones</strong> de las crónicas solo las ven el club y el cuerpo técnico de la plantilla del jugador (el administrador de la plataforma, sin poder tocarlas); ni el jugador ni sus compañeros las ven mientras nadie las registra. Registrada (o enlazada con la lesión que el jugador ya tenía abierta), es una lesión más.</li>
        <li>Una lesión que dice <strong>dónde fue</strong> sale como registrada en los sucesos del acta de ese partido o, si fue en un entrenamiento, en esa sesión («Se lesionó aquí»), solo para quien puede ver esa lesión: el club, su cuerpo técnico y el propio jugador.</li>
        <li>Los <strong>datos de salud</strong> (el detalle de la lesión y sus documentos médicos) solo los ven el club, su cuerpo técnico y el propio jugador; sus compañeros solo ven que está lesionado. Los documentos médicos se guardan fuera de cualquier carpeta pública y solo se entregan, sin copias en caché, a quien puede abrirlos.</li>
        <li>El <strong>historial de lesiones</strong> de cada jugador reúne las de todas sus temporadas en el club (por su cuenta o, si no la tenía, por su nombre en el mismo equipo, solo cuando no hay duda de que es él) y nunca sale del club: lo ven el club, el cuerpo técnico de su plantilla actual y él mismo; los documentos médicos de otras temporadas, solo el club y el propio jugador. Si una lesión sigue abierta al empezar la temporada siguiente, pasa a su plantilla de esa temporada con la misma fecha del parte (con el mismo criterio para saber que es él), para que no salga disponible; sus documentos médicos se quedan donde se subieron y en la temporada anterior queda como historial.</li>
        <li>El club o su cuerpo técnico pueden dar a una persona concreta un <strong>pase de un partido</strong> (un código de un solo uso, gratuito o de pago) que le deja ver dentro de la plataforma el acta interna de ese equipo en ese partido o su vídeo. Con el acta ve, sin poder cambiar nada, la línea de cada jugador que está en ella (el dorsal del acta oficial, los minutos, las acciones, las tarjetas y la nota) y los datos del equipo, pero nunca las notas del cuerpo técnico, ni las de cada jugador ni las del partido. El pase queda ligado a la cuenta que lo canjea; el club y quien lo generó (también si después deja el cuerpo técnico de ese equipo) ven el nombre de esa cuenta y cuándo lo canjeó, nunca su correo.</li>
        <li>También pueden <strong>mandar el pase a una cuenta concreta</strong> de la plataforma, que eligen buscándola por su nombre. En ese buscador solo salen los clubes y los técnicos con perfil (los mismos que encuentra cualquier usuario en el buscador general), los jugadores de las plantillas que lleva quien lo manda y quien ya ha tratado con él por los pases (le pidió acceso, o canjeó o recibió uno de sus pases), con su nombre y sus equipos o cómo trató con él; nunca su correo ni su foto, y nunca quien ya ve lo interno de esa plantilla. La cuenta elegida recibe un aviso dentro de la plataforma y es la única que puede canjear ese pase; el club y quien lo mandó ven a qué cuenta lo mandaron. Lo que se escribe en ese buscador no se guarda en las estadísticas de uso.</li>
        <li>Si la plantilla se abre a solicitudes, cualquier usuario puede pedir ese pase al club, que decide si lo concede. Abrirla no hace visible nada por sí mismo. El club y su cuerpo técnico son responsables de a quién dan acceso y de informar a sus jugadores.</li>
        <li>La cuenta del club ve el <strong>espacio de vídeo</strong> de todos sus equipos: lo que ocupa cada vídeo, cuándo se subió y el nombre de quien lo subió, y las subidas en curso (de quién son y cuánto llevan); nunca el correo de nadie.</li>
        <li>Cada vídeo muestra a todos los que pueden verlo cuántas <strong>personas lo han visto</strong>. Quién lo ha visto (su nombre, si lo vio con un pase, la primera y la última vez y cuántas veces) solo lo ven quien lo subió, mientras siga en el cuerpo técnico de ese equipo, y el club del equipo; nunca el correo de nadie. Cuenta a cada persona una vez, cuando lleva unos segundos reproduciéndolo (abrirlo no basta), y volver a verlo suma una vez más pasada media hora desde la última; lo que ven quien lo subió y el club no cuenta.</li>
        <li>Cada <strong>jugada destacada</strong> la ve quien la tiene en su biblioteca: quien la recortó y los jugadores a los que el cuerpo técnico se la mandó. La cuenta del club ve además las de sus jugadores que salen de los vídeos de sus equipos, también de quien ya se fue (las imágenes son de sus partidos), y cuántas le cubre a cada uno; y, en su espacio de vídeo, cada jugada que lo ocupa (también las del cuerpo técnico y las adjuntas a sus notas a los árbitros), con su título y cuántas cuentas la tienen, sin sus nombres. Nunca las cambia ni las quita. Ni los compañeros ni el cuerpo técnico ven las que guarda un jugador.</li>
        <li>Son públicos, como lo son en sus fuentes, los calendarios, resultados, clasificaciones y actas oficiales; también el perfil de cada técnico con su cuenta (sus equipos y su balance, sacados de las actas oficiales), las notas a los árbitros con las jugadas que adjunta cada equipo, la web y las redes sociales que cada club pone en su perfil (en la ficha de cada uno de sus equipos; al pulsarlas se abren en otra pestaña sin decirle a esa web desde qué página vienes) y, de cada club, técnico o jugador con la cuenta verificada, que lo está y desde qué fecha (la insignia junto a su nombre).</li>
        <li>Las estadísticas comparativas «frente a la liga» y «En la liga» de un jugador usan, de forma agregada (medias, mejor cifra, percentiles y su puesto), las actas internas de su plantilla y las de las plantillas abiertas a solicitudes, y solo las ve quien puede ver la ficha de ese jugador. Para comparar uno a uno solo salen sus compañeros de plantilla y, de otras plantillas abiertas a solicitudes, los jugadores que han hecho público su perfil (con su nombre, su equipo y sus cifras de la temporada); los demás solo cuentan en las medias. Quien no quiera salir puede dejar su perfil como privado en cualquier momento.</li>
        <li>El personal de administración de Atilen puede consultar los datos en modo de solo lectura para dar soporte, garantizar la seguridad y atender requerimientos legales, con verificación en dos pasos y deber de confidencialidad. No puede abrir los documentos médicos. Puede ver los vídeos de partido con ese mismo fin (lo que ve no cuenta en las visualizaciones) y borrar los archivos de vídeo que ya no pertenecen a ningún vídeo, como los que quedan de uno eliminado.</li>
        <li>La <strong>taquilla</strong> de los partidos solo la ve la cuenta del club, que es la que la lleva; ni su cuerpo técnico ni sus jugadores. Con el <strong>enlace de la puerta</strong> que saca el club, quien lo tenga ve y lleva la taquilla de ese partido mientras el enlace vale, sin cuenta y sin ver nada más del club.</li>
        <li>La <strong>agenda del club</strong> junta, solo para la cuenta del club, los entrenamientos y partidos de todas sus plantillas con lo mismo que ya ve en cada una (convocatorias, quién viene y quién no puede jugar). No incluye la agenda propia de cada entrenador.</li>
        <li>Un jugador vinculado puede desvincularse de su ficha en cualquier momento desde su panel.</li>
      </ul>
    </section>

    <section>
      <h2>8. Menores de edad</h2>
      <ul>
        <li>Atilen está dirigido a equipos de categoría absoluta y no admite cuentas de menores de edad: al darse de alta, cada usuario confirma que es mayor de edad.</li>
        <li>Si en una plantilla figura excepcionalmente un menor, el club debe contar con la autorización de sus padres o tutores para tratar sus datos en la plataforma y, si aparece en un vídeo, para la grabación y su difusión en ella.</li>
        <li>En las actas oficiales, la federación publica a los menores solo con su nombre de pila; Atilen mantiene esa presentación.</li>
      </ul>
    </section>

    <section>
      <h2>9. Destinatarios, encargados y transferencias</h2>
      <p>No vendemos ni cedemos datos personales a terceros. Acceden a ellos, como encargados del tratamiento y con contrato conforme al artículo 28 del RGPD:</p>
      <ul>
        <li><strong>Alojamiento</strong>: {{ legalEntity.hosting }}.</li>
        <li><strong>Almacenamiento de los vídeos de partido y de sus jugadas</strong> (las destacadas y las adjuntas a las notas a los árbitros): {{ legalEntity.videoStorage }}. Guarda los archivos y los sirve directamente al reproductor de quien tiene acceso, con enlaces firmados que caducan; no los analiza ni los usa para nada más.</li>
        <li><strong>Copias de seguridad</strong>: {{ legalEntity.videoStorage }}, en un espacio aparte del de los vídeos. Recibe las copias ya cifradas por Atilen y no puede leerlas: la clave no sale de Atilen.</li>
        <li><strong>Pagos</strong>: {{ legalEntity.payments }}, que cobra las licencias y los pases como encargado del tratamiento. Los datos de la tarjeta o del medio de pago los recoge ella en su propia página, sin pasar por Atilen, y trata como responsable propio, conforme a su <a :href="legalEntity.paymentsPrivacyUrl" target="_blank" rel="noopener">política de privacidad</a>, lo que la ley le exige a ella (prevenir el fraude y el blanqueo de capitales) y los datos fiscales y bancarios con los que cada club da de alta su cuenta de cobro.</li>
        <li><strong>Correo electrónico</strong>: {{ legalEntity.mailer }}, que recibe tu dirección de correo y cada mensaje que te mandamos sobre tu cuenta solo para entregarlo, y guarda los que nos escribes a nuestras direcciones de contacto.</li>
      </ul>
      <p>
        Cuando los dos clubes de un partido acuerdan un cambio de horario, la plataforma manda el acuerdo, en su nombre, a la
        federación que organiza la competición (la Federación Nacional en las ligas nacionales y la de la comunidad autónoma
        en las autonómicas, al correo que tenga configurado en la plataforma), que lo trata como responsable propio para
        gestionar el calendario. Lleva el partido, la fecha que tenía y la acordada, quién lo propuso y quién lo
        aceptó y los correos de las cuentas de los dos clubes, a los que van sus respuestas y una copia del envío. Los mensajes
        que se han escrito los clubes no se mandan.
      </p>
      <p>
        El análisis de los vídeos se hace en nuestros propios equipos o en los del proveedor de alojamiento, sin enviar las
        imágenes a otros terceros. Podemos comunicar datos a autoridades públicas cuando una norma lo exija.
      </p>
      <p>
        Los vídeos, las copias de seguridad y los correos se guardan en la Unión Europea, pero algunos de estos proveedores pueden tratar datos desde
        fuera del Espacio Económico Europeo: Cloudflare, Inc. tiene su sede en Estados Unidos, y Stripe y Zoho se apoyan en
        empresas de su grupo de fuera del EEE para prestar el servicio y darle soporte. En esos casos la transferencia va con
        las garantías del capítulo V del RGPD que recoge el contrato de cada uno: el Marco de Privacidad de Datos UE-EE. UU.
        (una decisión de adecuación) o las cláusulas contractuales tipo de la Comisión Europea.
      </p>
      <p>
        Si activas las notificaciones, cada aviso viaja cifrado por el servicio de notificaciones de tu navegador (Google,
        Mozilla, Apple o Microsoft, según el navegador), que lo entrega a tu dispositivo sin poder leer su contenido: solo ve
        la dirección de tu suscripción, el tamaño del mensaje y cuándo sale. Ese servicio lo elige el fabricante de tu
        navegador, no Atilen, y puede estar fuera del Espacio Económico Europeo, con las garantías del capítulo V del
        RGPD que aplique cada uno (como el Marco de Privacidad de Datos UE-EE. UU.).
      </p>
    </section>

    <section>
      <h2>10. Tus derechos</h2>
      <p>
        Puedes ejercer los derechos de <strong>acceso, rectificación, supresión, oposición, limitación del tratamiento y
        portabilidad</strong>, y retirar un consentimiento prestado, escribiendo a
        <MailLink :email="legalEntity.privacyEmail" /> con una copia de un documento que acredite tu
        identidad. Respondemos en el plazo de un mes. También puedes reclamar ante la Agencia Española de Protección de
        Datos (<a href="https://www.aepd.es" target="_blank" rel="noopener">www.aepd.es</a>).
      </p>
      <p>
        El <strong>acceso y la portabilidad</strong> también los ejerces tú mismo, sin escribirnos: en tu configuración
        (en «Mi perfil», si eres jugador), «Tus datos» descarga al momento un archivo ZIP con todo lo que guardamos de tu
        cuenta: un fichero en formato JSON, legible por otros servicios, con tu cuenta, tu perfil, tu licencia y sus pagos,
        tus plantillas, lesiones, titulaciones, pases, avisos, sesiones y lo que has hecho según el registro de actividad;
        tu foto y tus documentos, y un texto que explica cada parte. Los vídeos van como lista: se ven y se descargan en
        Atilen. Para que nadie la use para cargar el servicio, se puede descargar una vez cada 5 minutos y 5 veces al día.
      </p>
      <p>
        La <strong>supresión</strong> de tu cuenta también la pides tú mismo, en el mismo sitio: «Darme de baja», con tu
        contraseña. La cuenta deja de poder usarse al momento, se cierran todas sus sesiones y se cancela la renovación de
        tu licencia (sin devolución de lo ya pagado); a los 30 días se borra, y hasta entonces puedes cancelar la baja
        entrando con tu email y tu contraseña. Un club con saldo de los pases sin cobrar tiene que cobrarlo antes. Al
        borrarse la cuenta:
      </p>
      <ul>
        <li><strong>Jugador</strong>: se borran tu perfil, tu foto, tus lesiones con sus documentos médicos, tus seguimientos, tus jugadas destacadas y tus avisos. Tu ficha en las plantillas en las que has estado se queda en su historial, en el grupo «De baja», con el nombre que le puso el club y sin enlace a tu cuenta.</li>
        <li><strong>Cuerpo técnico</strong>: se borran tu perfil, tus titulaciones con sus documentos, tu biblioteca, tus sesiones planificadas, tus seguimientos y tus jugadas destacadas, y terminan tus nombramientos. Lo que anotaste en las plantillas de tus equipos (convocatorias, actas, lesiones, notas a los árbitros) se queda en ellas a nombre de «Técnico dado de baja».</li>
        <li><strong>Club</strong>: el club queda cerrado y sus equipos, libres. Sus plantillas se guardan sin que nadie pueda verlas ni entrar en ellas durante el plazo del apartado 11, por si el club vuelve a darse de alta.</li>
      </ul>
      <p>
        Tu email queda libre para otra cuenta. Lo que la ley nos obliga a guardar (compras, pagos y movimientos del saldo
        de un club) se queda bloqueado durante su plazo (apartado 11), sin usarlo para nada más, y el registro de actividad
        conserva tu nombre en lo que hiciste hasta que caduca.
      </p>
      <p>
        Si te opones al tratamiento de tus datos como jugador, dejaremos de calcular tu nota y de mostrar tus estadísticas a
        terceros, salvo los datos que sigan publicados por las fuentes oficiales de la competición. Si retiras el
        consentimiento para tus datos de salud, se borran el detalle de tus lesiones y sus documentos médicos.
      </p>
    </section>

    <section>
      <h2>11. Conservación</h2>
      <ul>
        <li>Datos de la cuenta: mientras exista. Tras pedir la baja, 30 días más, durante los que puedes cancelarla; después se borran como dice el apartado 10, y lo que acredita la baja (cuándo se pidió y se cumplió) queda bloqueado 5 años, el plazo de prescripción de las acciones legales, y después se elimina.</li>
        <li>Plantillas de un club que se da de baja: cerradas, sin que nadie las vea, durante 1 año por si el club vuelve; después se borran con lo suyo (actas, estadísticas, entrenamientos, lesiones, vídeos y pases), con la taquilla de sus partidos y sus nombramientos, salvo las compras y los pagos, que siguen su propio plazo. Las jugadas destacadas que guardaron sus jugadores y técnicos son de ellos y se quedan.</li>
        <li>Correos de la cuenta: no guardamos su contenido, ni el enlace para poner una contraseña nueva (caduca a la hora y vale una sola vez) ni el de verificar la cuenta (caduca a los 7 días); de la verificación solo guardamos desde cuándo está verificada, mientras exista la cuenta. Los registros técnicos solo anotan que salió cada correo, con la dirección a medias.</li>
        <li>Actas internas, notas, estadísticas, entrenamientos, asistencia y convocatorias: mientras exista la plantilla; el cuerpo técnico puede corregir o eliminar lo anotado. Lo de un jugador que causa baja se conserva como historial de la plantilla (en el grupo «De baja»), sin que se le pueda anotar nada nuevo salvo que se le reincorpore. Lo que el navegador del técnico guarda del acta interna, solo para su cuenta, se borra de él al llegar al servidor o al descartarlo; la copia para abrirla sin conexión, al quitarla del móvil o al salir de la cuenta (si no se preparó para el campo, en cuanto no queda nada por enviar).</li>
        <li>Titulaciones y sus documentos: mientras exista la cuenta del técnico, que las cambia o las borra cuando quiera (borrar una titulación o cambiar su documento borra el archivo anterior); se borran con la cuenta.</li>
        <li>Lesiones y documentos médicos: mientras exista la plantilla de cada temporada (de ahí sale el historial de lesiones de cada jugador), hasta que el cuerpo técnico los borre o hasta que el jugador retire su consentimiento. Borrar una lesión borra sus documentos; si tenía una recaída, esa se queda como una lesión más, y si había pasado a la temporada siguiente, la de allí se queda.</li>
        <li>Posibles lesiones de las crónicas: la frase y el enlace que se leen de la crónica se borran a los 60 días; la posible lesión que nadie registra, también a los 60 días (antes, si la crónica deja de contarlo), y la registrada se queda con su lesión mientras esta exista (si se borra la lesión, o si la lesión pasa a decir que fue en otro sitio, queda descartada y se borra con las demás).</li>
        <li>Vídeos y su análisis: hasta que los elimine quien los subió o se borre la plantilla. Las visualizaciones de cada vídeo y las imágenes de los jugadores de su análisis se borran con él. El ordenador que hace el análisis guarda la copia del vídeo con la que trabaja y lo que saca de ella (como las posiciones y las imágenes de los jugadores) hasta que el vídeo se borra: lo comprueba al ponerse en marcha y cada hora, y entonces lo borra todo.</li>
        <li>Jugadas destacadas: hasta que las quite de su biblioteca quien las tiene o se borre su cuenta, aunque se haya borrado el vídeo del partido; el recorte se borra en el plazo de un día desde que ya no lo tiene nadie.</li>
        <li>Notas a los árbitros: mientras la temporada esté disponible en la plataforma, con sus jugadas adjuntas (su recorte se conserva mientras lo use la nota, aunque se borre el vídeo del partido).</li>
        <li>Seguimientos con sus notas, biblioteca de ejercicios y sesiones planificadas propias: mientras exista la cuenta, también con la licencia individual caducada (para cuando la renueve o entre en un club); quien los crea los cambia o los borra cuando quiera, y se borran con la cuenta. Si su club retira de la plantilla publicada a un jugador seguido, deja de mostrarse y solo queda la nota de quien le sigue, hasta que la borre o deje de seguirle.</li>
        <li>Taquilla de los partidos: mientras exista la cuenta del club (también con la licencia caducada, para cuando la renueve; si se da de baja, un año más, con sus plantillas), que la corrige o la borra cuando quiera; un partido añadido por el club, igual, y al borrarlo se borra con su taquilla. Las entradas apuntadas en directo, cada una con su hora y su móvil, se quedan hasta que el club corrige las cifras a mano (entonces se suman a ellas y se borran) o borra la taquilla. El enlace de la puerta deja de valer al acabar el día siguiente al del partido, o antes si el club lo quita. Lo que el navegador guarda mientras no hay cobertura se borra en cuanto llega al servidor.</li>
        <li>Cambios de horario: con su conversación, mientras exista el partido en la plataforma; los avisos que generan, como el resto de avisos de la campanita. La copia que recibe la federación la conserva ella según su propia política.</li>
        <li>Datos de compras, y los movimientos del saldo de cada club con sus cobros: 6 años, el plazo de la normativa mercantil, que cubre también el de la fiscal; tras la baja de la cuenta, bloqueados durante ese plazo y después eliminados (en el saldo de un club que sigue solo se borra el nombre de quien compró, porque el saldo es la suma de sus movimientos).</li>
        <li>Datos deportivos de fuentes públicas: mientras se mantengan publicados y la temporada esté disponible en la plataforma.</li>
        <li>Notificaciones: la suscripción de cada dispositivo, hasta que las desactives, lo quites en tu configuración o salgas de tu cuenta en ese navegador (también se borra cuando su servicio dice que ya no existe o tras cinco envíos fallidos seguidos); los tipos silenciados, mientras exista la cuenta. Las notificaciones en sí no se guardan: son los avisos de la campanita.</li>
        <li>Entrar con huella o cara: cada dispositivo, hasta que lo quites en tu configuración o se borre la cuenta. Quitarlo de Atilen no lo borra del dispositivo ni de tu gestor de contraseñas: allí se quita aparte.</li>
        <li>Copias de seguridad: cifradas y cada pocas horas; se guardan las de los últimos 7 días, una por semana durante 8 semanas y una por mes durante 13 meses, y solo se usan para recuperar el servicio si se pierden o se dañan los datos. Lo que se borra de la plataforma sigue en las copias anteriores hasta que caducan (como mucho, 13 meses); si hubiera que restaurar una, volveríamos a borrar lo que se hubiera pedido suprimir después de hacerla.</li>
        <li>Registro de actividad: 2 años desde cada acción; lo que acredita una baja, 5 años, como los datos de la cuenta que quedan bloqueados.</li>
        <li>Solicitudes de piloto: un año desde la última vez que la atendimos (o desde que llegó, si nadie la ha tocado). Si el club se da de alta, lo que guardamos de él es ya el de su cuenta.</li>
        <li>Analítica propia: 13 meses; tus elecciones sobre las cookies, 2 años (cada una vale un año y se guarda otro para poder demostrarla). Registros técnicos del servidor: 12 meses.</li>
      </ul>
    </section>

    <section>
      <h2>12. Seguridad</h2>
      <p>
        Las contraseñas se guardan con funciones de resumen irreversibles y se exige una contraseña robusta; la comunicación
        va cifrada (HTTPS); el acceso a los datos de cada plantilla está limitado por su visibilidad y por los nombramientos
        vigentes del club; los vídeos se sirven con tickets de corta duración y, cuando se guardan en el almacenamiento de
        vídeos, con enlaces firmados que caducan en pocas horas; los documentos médicos no se sirven nunca en
        abierto, y el acceso de administración exige verificación en dos pasos. El enlace para poner una contraseña nueva solo
        llega al correo de la cuenta, caduca a la hora, vale una sola vez y, al usarlo, cierra todas las sesiones abiertas;
        pedirlo responde lo mismo exista o no la cuenta y tiene un límite de peticiones. El enlace para verificar la cuenta
        también solo llega a su correo, caduca a los 7 días y deja de valer si cambia la contraseña. Hacemos copias de
        seguridad cifradas cada pocas horas, que se guardan fuera del servidor, y cada semana comprobamos que se pueden
        restaurar; mantenemos también registros de acceso y un registro de actividad con las acciones delicadas, también las de la administración. Si se produjera una brecha de seguridad con riesgo para los interesados, la notificaríamos a la autoridad de
        control y, cuando proceda, a los afectados en los plazos legales.
      </p>
      <p>
        Las notificaciones salen cifradas con las claves que crea tu navegador, solo a los servicios de notificaciones de los
        navegadores conocidos, y un navegador recibe las de una sola cuenta: la última que las activó en él (al salir de la
        cuenta se desactivan). Como se ven en la pantalla de bloqueo, la de una posible lesión llega sin el nombre del jugador
        y la de una falta a un entrenamiento, sin el motivo; el detalle está en la web.
      </p>
      <p>
        Para entrar con huella o cara usamos passkeys, el estándar WebAuthn de los navegadores: tu dispositivo guarda una
        clave privada que solo vale para Atilen y la desbloquea con tu huella, tu cara o su PIN; nosotros guardamos la clave
        pública, que no sirve para entrar, y cada entrada se firma sobre un reto que vale una sola vez y unos minutos. Añadir
        un dispositivo pide tu contraseña y te avisa por correo, la administración no puede entrar así y los intentos
        tienen el mismo bloqueo que la contraseña.
      </p>
    </section>

    <section>
      <h2>13. Cookies y almacenamiento local</h2>
      <p>
        Atilen no utiliza cookies de publicidad ni de terceros. Guarda en el almacenamiento de tu navegador lo necesario
        para funcionar (tu sesión, que haya una sola por navegador, tu elección sobre las cookies, la subida de un vídeo que
        se ha cortado y, en el acta interna, lo apuntado que aún no ha llegado al servidor y la copia para abrirla sin
        conexión), una cookie necesaria que renueva tu sesión sin volver a escribir la contraseña (solo la lee nuestro
        servidor, no el código de la web, y cambia en cada renovación; de cada sesión guardamos en el servidor una huella
        irreversible de esa cookie, nunca la cookie, cuándo se abrió, cuándo se usó por última vez y cuándo caduca, sin tu IP
        ni tu dispositivo, y se borra pasada una semana desde que se cierra o caduca), el pequeño programa de la web que el
        navegador deja instalado (el <em>service worker</em>, que permite instalarla como una app, enseña una página propia
        cuando no hay conexión, abre sin conexión un acta preparada para el campo y recibe las notificaciones; solo guarda
        esa página y, con un acta preparada, los archivos de la app, nunca datos), la suscripción a las notificaciones si las
        activas y las preferencias que tú eliges (tema, temporada, vistas del calendario y de la asistencia, listas
        agrupadas por posición y búsquedas recientes), que están exentas de consentimiento. Con tu permiso, y solo entonces,
        mide de forma anónima qué páginas, búsquedas y botones se usan (analítica propia): esos datos se guardan en nuestros
        servidores con un identificador aleatorio, sin tu IP, no se comparten con nadie y se borran a los 13 meses. Guardamos
        también tu elección (qué aceptaste y cuándo) 2 años, para poder demostrarla. Qué guarda cada dato, cuánto dura y cómo cambiar
        tu elección está en la <RouterLink to="/cookies" class="text-accent-400 hover:underline">política de cookies</RouterLink>.
      </p>
    </section>

    <section>
      <h2>14. Fuentes de terceros</h2>
      <p>
        Los datos deportivos se obtienen de las fuentes citadas en el apartado 3, a las que se atribuyen y enlazan en la
        propia plataforma. Atilen cuenta con los servicios de FútbolAsturiano, diario independiente digital del fútbol
        asturiano (futbolasturiano.es), que autoriza el uso de sus calendarios, resultados, clasificaciones, plantillas
        publicadas y escudos de los equipos. De sus crónicas de los partidos solo se lee si cuentan que un jugador se
        lesionó, para avisar a su club (apartado 3): se guarda la frase que lo cuenta, con el enlace a la crónica, nunca la
        crónica entera. De esa frase se propone el tipo de lesión y dónde fue en el cuerpo, sin guardarlo aparte: lo confirma
        o lo corrige quien la registra. Atilen no es un servicio oficial de la Real Federación de Fútbol del
        Principado de Asturias y no garantiza la exactitud de los datos que estas fuentes publican. Si detectas un error, el
        acta oficial enlazada prevalece.
      </p>
    </section>

    <section>
      <h2>15. Cambios en esta política</h2>
      <p>
        Publicaremos aquí cualquier cambio y, si es relevante, lo comunicaremos a los usuarios registrados. La fecha de la
        última versión figura al pie.
      </p>
    </section>
  </LegalPage>
</template>

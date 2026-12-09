import { priceOf } from '@/components/licensing/plans';
import type { LicensingCatalogDto } from '@/types/api';
import { staffCountLabel } from '@/utils/format';

export interface PlanFaq {
  q: string;
  a: string;
}

/** Las preguntas frecuentes de «Precios», con las cifras del catálogo (días de prueba, precios, topes, espacio). */
export function planFaqs(c: LicensingCatalogDto, money: (cents: number) => string): PlanFaq[] {
  return [
    {
      q: '¿Qué incluye la licencia de club?',
      a: 'La cuenta del club con todas sus herramientas para el primer equipo y todos sus filiales (el B, el C, la cantera…): actas internas, datos del equipo, lesiones, vídeos, previas y comparador. La cuenta del club lleva la taquilla de los partidos, los pases y los nombramientos y lo consulta todo; las plantillas (fichas, agenda, convocatorias, actas internas…) las lleva su cuerpo técnico, con licencias de técnico.',
    },
    {
      q: '¿Cómo se paga cada equipo?',
      a: `La licencia de club lleva un equipo, con su espacio de vídeo de ${c.includedStorageGb} GB. Cada equipo más se paga aparte: ${money(priceOf(c.team, 'Monthly'))}/mes o ${money(priceOf(c.team, 'Yearly'))}/año, con sus propios ${c.includedStorageGb} GB. Así un club con cantera paga solo por los equipos que lleva. Si añades uno con la licencia ya pagada, se cobra al momento la parte que queda hasta la renovación (durante la prueba, nada); el que quitas sigue pagado hasta la renovación y desde entonces deja de pagarse, con sus ampliaciones.`,
    },
    {
      q: '¿Para qué sirven las licencias de técnico?',
      a: `Cada una es una cuenta para alguien del cuerpo técnico (entrenador, segundo, delegado, fisio, analista…) en cualquiera de los equipos del club: es una bolsa que repartes como quieras. Se compran una vez contratada la licencia de club, hasta ${c.maxStaffSeats} por club. Los jugadores no cuentan: la plantilla es ilimitada.`,
    },
    {
      q: '¿Qué incluye la prueba?',
      a: `${c.trialDays} días con la licencia de club, todos sus equipos, ${staffCountLabel(c.trialStaffSeats)} y ${c.includedStorageGb} GB para los vídeos de cada equipo desde que das de alta el club, sin tarjeta. Si contratas durante la prueba no pierdes ni un día: el primer cobro llega cuando acaba.`,
    },
    {
      q: '¿Puedo añadir o quitar técnicos después?',
      a: 'Sí, cuando quieras. Los que añades valen ya y se cobra al momento, con el método de pago guardado, la parte que queda hasta la renovación: si queda medio mes, la mitad de lo que cuesta cada uno. Durante la prueba no se cobra nada hasta que acaba. Desde la renovación se pagan enteros. Los que quitas siguen hasta la renovación y desde entonces ya no se pagan; nunca por debajo de los técnicos que tienes nombrados.',
    },
    {
      q: '¿Cuánto espacio hay para los vídeos?',
      a: `Cada equipo tiene su espacio: ${c.includedStorageGb} GB para sus vídeos, también durante la prueba, y su cuerpo técnico solo ve el suyo. Cuenta lo que ocupa cada vídeo (menos cuando el servidor lo comprime) y lo que reservan las subidas en curso. Si se llena, ese equipo no sube más vídeos hasta borrar alguno o que el club amplíe su espacio: cada ampliación suma ${c.storagePackGb} GB, hasta ${c.maxStoragePacks} por equipo, y se contrata una vez contratada la licencia de club. Como con los técnicos, la que añades vale ya y se cobra la parte que queda hasta la renovación; la que quitas baja el espacio ya y se deja de pagar en la renovación, nunca por debajo de lo que ocupan los vídeos del equipo.`,
    },
    {
      q: '¿Puedo cambiar de facturación?',
      a: 'Sí, de mensual a anual o al revés. Durante la prueba es inmediato; con un periodo ya pagado se aplica en la siguiente renovación.',
    },
    {
      q: '¿Hay permanencia? ¿Cómo cancelo?',
      a: 'No hay permanencia. Cancela la renovación desde tu club y mantienes el acceso hasta el final de lo pagado; después no se cobra nada más.',
    },
    {
      q: '¿Qué pasa si caduca la licencia?',
      a: 'No se borra nada. El club, el cuerpo técnico y los jugadores de todos sus equipos dejan de ver sus datos privados (actas internas, estadísticas, lesiones, vídeos) hasta que el club la renueve; los datos públicos de la federación siguen visibles.',
    },
    {
      q: '¿Qué pasa si falla un cobro?',
      a: `Se reintenta automáticamente y el club mantiene el acceso ${c.renewalGraceDays} días mientras tanto. Si no se consigue cobrar, la suscripción se cancela y la licencia caduca.`,
    },
    {
      q: '¿Cómo se paga?',
      a: c.provider === 'mock'
        ? 'Ahora mismo los pagos están en modo de prueba: puedes recorrer todo el proceso, pero no se cobra nada. Cuando se conecte la pasarela se pagará con tarjeta en Stripe, con el IVA incluido y la factura de cada cobro.'
        : 'Con tarjeta, en la pasarela segura de Stripe: Atilen no ve ni guarda los datos de tu tarjeta. Los precios incluyen el IVA y recibes la factura de cada cobro.',
    },
  ];
}

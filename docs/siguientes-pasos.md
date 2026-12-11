# Siguientes pasos sugeridos

- Pasarela de pago real: la página de pago ya admite la vuelta de Stripe Checkout y la API de publicación cobra las
  licencias con Stripe (en el resto de entornos, con la simulada), pero falta probarlo de punta a punta; falta también la
  cuenta de cobro real de los clubes (Stripe Connect), sin la que los pases solo pueden ser gratis.
- Retransmisión en directo de los partidos (el acta interna ya se rellena desde el móvil en el campo, también sin
  cobertura: «Preparar para el campo»).
- Lo que quedó como opcional en la revisión del piloto: segundo factor para las cuentas de club, permisos por función del
  cuerpo técnico y el portal de cliente de Stripe para que el club cambie su método de pago y descargue sus facturas.
- Rellenar los datos del titular en `src/legal/entity.ts` antes de abrir el servicio al público.

# Siguientes pasos sugeridos

- Pasarela de pago real: la página de pago ya admite la vuelta de Stripe Checkout y la API de publicación cobra las
  licencias con Stripe (en el resto de entornos, con la simulada), pero falta probarlo de punta a punta; falta también la
  cuenta de cobro real de los clubes (Stripe Connect), sin la que los pases solo pueden ser gratis.
- Rellenar el acta desde el móvil nada más terminar el partido, también sin cobertura (la web ya se instala como app,
  con accesos directos; hoy, el acta en papel), y retransmisión en directo de los partidos.
- Rellenar los datos del titular en `src/legal/entity.ts` antes de abrir el servicio al público.

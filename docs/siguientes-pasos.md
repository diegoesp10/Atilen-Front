# Siguientes pasos sugeridos

- Pasarela de pago real: la página de pago ya admite la vuelta de Stripe Checkout, pero la API usa la simulada en todos
  los entornos; falta también la cuenta de cobro real de los clubes, sin la que los pases solo pueden ser gratis.
- Rellenar el acta desde el móvil nada más terminar el partido, también sin cobertura (la web ya se instala como app;
  hoy, el acta en papel), y retransmisión en directo de los partidos.
- Rellenar los datos del titular en `src/legal/entity.ts` antes de abrir el servicio al público.

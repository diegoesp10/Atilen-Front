/**
 * Lo que tapa abajo la barra de navegación del móvil y la tablet (TabBar la apunta en --tab-bar-h, con la zona segura);
 * 0 sin ella. Los desplegables que se colocan solos (debajo si cabe, si no encima) no cuentan ese trozo como sitio libre.
 */
export function tabBarHeight(): number {
  return parseFloat(document.documentElement.style.getPropertyValue('--tab-bar-h')) || 0;
}

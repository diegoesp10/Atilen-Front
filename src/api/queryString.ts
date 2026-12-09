/** «?a=1&b=2» con los valores que haya (vacío si no hay ninguno). */
export function qs(params: Record<string, string | null | undefined>): string {
  const query = new URLSearchParams(Object.entries(params).filter((entry): entry is [string, string] => !!entry[1])).toString();
  return query ? `?${query}` : '';
}

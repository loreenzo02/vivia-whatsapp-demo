/** Minúsculas y sin acentos, para que "Chamberí" y "chamberi" coincidan. */
export function normalize(s: string): string {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

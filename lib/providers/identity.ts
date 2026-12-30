const CONTROL_LETTERS = "TRWAGMYFPDXBNJZSQVHLCKE";
const NIE_PREFIXES = "XYZ";

/**
 * Comprueba la letra de control de un DNI o NIE. Detecta errores al escribirlo,
 * pero no demuestra que el documento exista ni que sea del candidato: para eso
 * haría falta un proveedor de verificación de identidad.
 */
export function isValidSpanishId(input: string): boolean {
  const match = /^([XYZ]?)(\d{7,8})([A-Z])$/.exec(input.trim().toUpperCase());
  if (!match) return false;

  const [, prefix, digits, letter] = match;
  if (digits.length !== (prefix ? 7 : 8)) return false;

  const number = Number(prefix ? `${NIE_PREFIXES.indexOf(prefix)}${digits}` : digits);
  return CONTROL_LETTERS[number % 23] === letter;
}

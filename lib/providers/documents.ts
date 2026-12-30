export type DocumentStatus = "approved" | "rejected";

/** Simulado: aprueba cualquier referencia. Aquí iría la lectura y validación reales del documento. */
export async function verifyDocument(reference: string): Promise<DocumentStatus> {
  return reference ? "approved" : "rejected";
}

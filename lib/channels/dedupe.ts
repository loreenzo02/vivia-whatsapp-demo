import { db, isUniqueViolation } from "@/lib/db";

/** Registra el id de un mensaje. Devuelve false si ya se había recibido (webhook reenviado). */
export async function markMessageProcessed(messageId: string): Promise<boolean> {
  try {
    await db.processedMessage.create({ data: { id: messageId } });
    return true;
  } catch (err) {
    if (isUniqueViolation(err)) return false;
    throw err;
  }
}

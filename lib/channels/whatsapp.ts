import { createHmac, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, OutboundMessage } from "./types";

const GRAPH_API_VERSION = "v20.0";

/** Convierte un mensaje del bot al formato de la WhatsApp Cloud API. */
export function buildWhatsAppPayload(to: string, message: OutboundMessage) {
  const base = { messaging_product: "whatsapp", to };

  if (message.list) {
    const rows = message.list.rows.slice(0, 10).map((row) => ({
      id: row.id.slice(0, 200),
      title: row.title.slice(0, 24),
      description: row.description?.slice(0, 72),
    }));
    return {
      ...base,
      type: "interactive",
      interactive: {
        type: "list",
        body: { text: message.text },
        action: { button: message.list.buttonLabel.slice(0, 20), sections: [{ rows }] },
      },
    };
  }

  if (message.buttons?.length) {
    const buttons = message.buttons.slice(0, 3).map((button) => ({
      type: "reply",
      reply: { id: button.id, title: button.title.slice(0, 20) },
    }));
    return {
      ...base,
      type: "interactive",
      interactive: { type: "button", body: { text: message.text }, action: { buttons } },
    };
  }

  return { ...base, type: "text", text: { body: message.text } };
}

export async function sendWhatsAppMessage(to: string, message: OutboundMessage): Promise<void> {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    throw new Error("Faltan WHATSAPP_TOKEN o WHATSAPP_PHONE_NUMBER_ID");
  }

  const res = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(buildWhatsAppPayload(to, message)),
  });
  // Solo el código: el cuerpo del error puede incluir el teléfono del candidato.
  if (!res.ok) throw new Error(`WhatsApp respondió ${res.status}`);
}

/** Parte del webhook de Meta que usa el bot. */
export interface WhatsAppWebhookBody {
  entry?: {
    changes?: {
      value?: {
        messages?: {
          id?: string;
          from: string;
          text?: { body: string };
          image?: { id: string };
          document?: { id: string };
          location?: { latitude: number; longitude: number };
          interactive?: { button_reply?: { title: string }; list_reply?: { title: string } };
        }[];
      };
    }[];
  }[];
}

/** Extrae el primer mensaje del webhook, o null si es un aviso de entrega o lectura. */
export function parseWhatsAppWebhook(body: WhatsAppWebhookBody): IncomingMessage | null {
  const message = body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  if (!message) return null;

  const tapped = message.interactive?.button_reply ?? message.interactive?.list_reply;
  return {
    from: message.from,
    text: tapped?.title ?? message.text?.body ?? "",
    mediaReference: message.image?.id ?? message.document?.id,
    location: message.location && { lat: message.location.latitude, lng: message.location.longitude },
    messageId: message.id,
  };
}

/**
 * Comprueba la firma X-Hub-Signature-256 de Meta. Sin ella, cualquiera podría
 * enviar un webhook falso haciéndose pasar por otro teléfono.
 */
export function verifyWhatsAppSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production"; // en local se permite sin firma

  const expected = Buffer.from(`sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`);
  const received = Buffer.from(signature ?? "");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

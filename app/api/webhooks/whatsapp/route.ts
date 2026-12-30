import { after, NextRequest, NextResponse } from "next/server";
import { markMessageProcessed } from "@/lib/channels/dedupe";
import type { IncomingMessage } from "@/lib/channels/types";
import { parseWhatsAppWebhook, sendWhatsAppMessage, verifyWhatsAppSignature } from "@/lib/channels/whatsapp";
import { handleIncomingMessage } from "@/lib/conversation/engine";

/** Meta llama aquí una vez, al dar de alta el webhook. */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;
  if (verifyToken && params.get("hub.mode") === "subscribe" && params.get("hub.verify_token") === verifyToken) {
    return new NextResponse(params.get("hub.challenge") ?? "");
  }
  return new NextResponse("Forbidden", { status: 403 });
}

/** Meta llama aquí con cada mensaje recibido y con cada aviso de entrega o lectura. */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  if (!verifyWhatsAppSignature(rawBody, req.headers.get("x-hub-signature-256"))) {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  let message: IncomingMessage | null;
  try {
    message = parseWhatsAppWebhook(JSON.parse(rawBody));
  } catch {
    return new NextResponse("Bad request", { status: 400 });
  }

  // Se responde 200 enseguida, porque Meta reenvía los webhooks lentos; el trabajo va después.
  if (message) {
    const incoming = message;
    after(() => replyTo(incoming));
  }
  return NextResponse.json({ ok: true });
}

async function replyTo(message: IncomingMessage): Promise<void> {
  try {
    if (message.messageId && !(await markMessageProcessed(message.messageId))) return;

    const { messages } = await handleIncomingMessage(message);
    for (const reply of messages) await sendWhatsAppMessage(message.from, reply);
  } catch (err) {
    console.error("Error al responder por WhatsApp:", (err as Error).message);
    await sendWhatsAppMessage(message.from, {
      text: "Lo siento, ha habido un problema técnico 😕 Inténtalo de nuevo en un momento.",
    }).catch(() => {});
  }
}

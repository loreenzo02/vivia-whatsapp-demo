import { NextRequest, NextResponse } from "next/server";
import type { Coordinates } from "@/lib/channels/types";
import { handleIncomingMessage } from "@/lib/conversation/engine";

interface ChatRequest {
  phone?: string;
  text?: string;
  mediaReference?: string;
  location?: Coordinates;
}

/** API del simulador web. El prefijo "web-" evita suplantar a un teléfono real. */
export async function POST(req: NextRequest) {
  const { phone, text, mediaReference, location } = (await req.json()) as ChatRequest;
  if (!phone?.startsWith("web-") || typeof text !== "string") {
    return NextResponse.json({ error: "Faltan phone (web-…) o text" }, { status: 400 });
  }

  try {
    const { messages, application } = await handleIncomingMessage({ from: phone, text, mediaReference, location });
    return NextResponse.json({
      messages,
      state: application?.state ?? null,
      score: application?.score ?? null,
      bookingUrl: application?.bookingUrl ?? null,
    });
  } catch (err) {
    console.error("Error en el simulador:", err);
    return NextResponse.json({ error: "No se ha podido procesar el mensaje" }, { status: 500 });
  }
}

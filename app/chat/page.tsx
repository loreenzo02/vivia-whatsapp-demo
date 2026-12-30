"use client";

import { useEffect, useRef, useState } from "react";
import type { Coordinates, OutboundMessage } from "@/lib/channels/types";

interface ChatMessage extends OutboundMessage {
  from: "bot" | "candidate";
}

interface ChatStatus {
  state: string | null;
  score: number | null;
  bookingUrl: string | null;
}

// Ubicación de reserva si el navegador no comparte la suya: Puerta del Sol.
const DEFAULT_LOCATION: Coordinates = { lat: 40.4168, lng: -3.7038 };

function getOrCreateSessionPhone(): string {
  const key = "vivia-chat-phone";
  let phone = sessionStorage.getItem(key);
  if (!phone) {
    phone = `web-${crypto.randomUUID().slice(0, 8)}`;
    sessionStorage.setItem(key, phone);
  }
  return phone;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<ChatStatus>();
  const phoneRef = useRef<string>("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    phoneRef.current = getOrCreateSessionPhone();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendPayload(displayText: string, body: { text: string; mediaReference?: string; location?: Coordinates }) {
    if (loading) return;
    setMessages((prev) => [...prev, { from: "candidate", text: displayText }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneRef.current, ...body }),
      });
      const data = await res.json();
      if (data.error) {
        setMessages((prev) => [...prev, { from: "bot", text: `⚠️ ${data.error}` }]);
        return;
      }
      setMessages((prev) => [
        ...prev,
        ...data.messages.map((m: OutboundMessage) => ({ ...m, from: "bot" as const })),
      ]);
      setStatus({ state: data.state, score: data.score, bookingUrl: data.bookingUrl });
    } finally {
      setLoading(false);
    }
  }

  function send(text: string) {
    if (!text.trim()) return;
    return sendPayload(text, { text });
  }

  async function sendLocation() {
    const coords = await new Promise<Coordinates>((resolve) => {
      if (!navigator.geolocation) {
        resolve(DEFAULT_LOCATION);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve(DEFAULT_LOCATION),
        { timeout: 3000 }
      );
    });
    return sendPayload(`📍 [ubicación compartida: ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}]`, {
      text: "",
      location: coords,
    });
  }

  function handleStart() {
    setStarted(true);
    send("hola");
  }

  const lastMessage = messages[messages.length - 1];
  const activeButtons = !loading && lastMessage?.from === "bot" ? lastMessage.buttons : undefined;
  const activeList = !loading && lastMessage?.from === "bot" ? lastMessage.list : undefined;

  return (
    <div className="mx-auto flex h-screen max-w-md flex-col bg-[#e5ddd5]">
      <header className="flex items-center gap-3 bg-[#075e54] px-4 py-3 text-white">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 font-bold">V</div>
        <div>
          <p className="font-semibold">Vivia Bot</p>
          <p className="text-xs text-white/80">simulador de prueba (no WhatsApp real)</p>
        </div>
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {!started && (
          <button
            onClick={handleStart}
            className="w-full rounded-lg bg-[#25d366] px-4 py-3 font-medium text-white shadow"
          >
            Empezar conversación de prueba
          </button>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.from === "candidate" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[80%] whitespace-pre-line break-words rounded-lg px-3 py-2 text-sm shadow ${
                m.from === "candidate" ? "bg-[#dcf8c6]" : "bg-white"
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}

        {activeButtons && activeButtons.length > 0 && (
          <div className="flex flex-wrap justify-end gap-2 pt-1">
            {activeButtons.map((b) => (
              <button
                key={b.id}
                onClick={() => send(b.title)}
                className="rounded-full border border-[#25d366] bg-white px-4 py-1.5 text-sm font-medium text-[#075e54] shadow hover:bg-[#e7fce4]"
              >
                {b.title}
              </button>
            ))}
          </div>
        )}

        {activeList && (
          <div className="ml-auto max-w-[80%] overflow-hidden rounded-lg border border-black/10 bg-white shadow">
            {activeList.rows.map((row) => (
              <button
                key={row.id}
                onClick={() => send(row.title)}
                className="block w-full border-t border-black/5 px-3 py-2 text-left text-sm first:border-t-0 hover:bg-[#e7fce4]"
              >
                <p className="font-medium text-[#075e54]">{row.title}</p>
                {row.description && <p className="text-xs text-gray-500">{row.description}</p>}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="max-w-[80%] rounded-lg bg-white px-3 py-2 text-sm text-gray-400 shadow">
              escribiendo…
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {status?.state && (
        <div className="border-t border-black/10 bg-white px-4 py-2 text-xs text-gray-600">
          Estado: <span className="font-medium">{status.state}</span>
          {status.score !== null && status.score !== undefined && (
            <> · Encaje: {Math.round(status.score * 100)}%</>
          )}
          {status.bookingUrl && (
            <>
              {" "}
              ·{" "}
              <a href={status.bookingUrl} target="_blank" className="text-blue-600 underline">
                reservar visita
              </a>
            </>
          )}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-center gap-2 border-t border-black/10 bg-[#f0f0f0] p-3"
      >
        <button
          type="button"
          title="Compartir ubicación"
          aria-label="Compartir ubicación"
          onClick={sendLocation}
          disabled={!started || loading}
          className="rounded-full border border-[#075e54] px-3 py-2 text-sm text-[#075e54] disabled:opacity-50"
        >
          📍
        </button>
        <button
          type="button"
          title="Enviar documento de prueba"
          aria-label="Enviar documento de prueba"
          onClick={() => sendPayload("📎 nomina-demo.pdf", { text: "", mediaReference: "nomina-demo.pdf" })}
          disabled={!started || loading}
          className="rounded-full border border-[#075e54] px-3 py-2 text-sm text-[#075e54] disabled:opacity-50"
        >
          📎
        </button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Escribe un mensaje…"
          aria-label="Mensaje"
          disabled={!started || loading}
          className="min-w-0 flex-1 rounded-full border border-black/10 px-4 py-2 text-sm outline-none disabled:bg-gray-100"
        />
        <button
          type="submit"
          disabled={!started || loading}
          className="rounded-full bg-[#075e54] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Enviar
        </button>
      </form>
    </div>
  );
}

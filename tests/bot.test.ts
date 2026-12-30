import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { buildWhatsAppPayload, parseWhatsAppWebhook, verifyWhatsAppSignature } from "@/lib/channels/whatsapp";
import { questionsFor } from "@/lib/conversation/questions";
import { computeScore, SCORE_THRESHOLD } from "@/lib/conversation/scoring";
import { upcomingVisitSlots } from "@/lib/providers/booking";
import { isValidSpanishId } from "@/lib/providers/identity";

const questions = questionsFor(JSON.stringify(["occupants", "contractType", "monthlyIncome", "pets"]));

function scoreOf(occupants: string, contractType: string, monthlyIncome: string, pets: string): number {
  const values = { occupants, contractType, monthlyIncome, pets };
  return computeScore(questions, Object.entries(values).map(([questionKey, value]) => ({ questionKey, value })));
}

test("un perfil ideal tiene el 100% de encaje", () => {
  assert.equal(Math.round(scoreOf("2", "Sí", "2500", "No") * 100), 100);
});

test("un perfil con ingresos bajos y sin contrato fijo no llega al mínimo", () => {
  assert.ok(scoreOf("5", "No", "700", "Sí") < SCORE_THRESHOLD);
});

test("la letra de control del DNI y del NIE se comprueba", () => {
  assert.ok(isValidSpanishId("12345678Z"));
  assert.ok(isValidSpanishId("x1234567l"));
  assert.ok(!isValidSpanishId("12345678A"));
  assert.ok(!isValidSpanishId("1234567Z"));
  assert.ok(!isValidSpanishId("hola"));
});

test("el webhook extrae el texto o el botón pulsado, e ignora los avisos de entrega", () => {
  const webhook = (message: object) => ({
    entry: [{ changes: [{ value: { messages: [{ id: "wamid.1", from: "34600000000", ...message }] } }] }],
  });
  assert.equal(parseWhatsAppWebhook(webhook({ text: { body: "hola" } }))?.text, "hola");
  assert.equal(parseWhatsAppWebhook(webhook({ interactive: { button_reply: { title: "Sí" } } }))?.text, "Sí");
  assert.equal(parseWhatsAppWebhook({ entry: [{ changes: [{ value: {} }] }] }), null);
});

test("solo se aceptan webhooks con la firma correcta", () => {
  process.env.WHATSAPP_APP_SECRET = "secreto-de-prueba";
  const body = '{"entry":[]}';
  const signature = `sha256=${createHmac("sha256", "secreto-de-prueba").update(body).digest("hex")}`;
  assert.ok(verifyWhatsAppSignature(body, signature));
  assert.ok(!verifyWhatsAppSignature(`${body} `, signature));
  assert.ok(!verifyWhatsAppSignature(body, null));
});

test("los mensajes con botones respetan el máximo de WhatsApp", () => {
  const buttons = ["1", "2", "3", "4"].map((id) => ({ id, title: id }));
  const payload = JSON.stringify(buildWhatsAppPayload("34600000000", { text: "Elige", buttons }));
  assert.equal(payload.match(/"type":"reply"/g)?.length, 3);
});

test("las visitas se ofrecen de lunes a viernes", () => {
  const friday = new Date(2026, 0, 2);
  assert.equal(upcomingVisitSlots(friday)[0], "Lunes 5/1 · 10:00");
});

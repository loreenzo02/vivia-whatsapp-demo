import { ApplicationState, type Candidate, type Property } from "@/app/generated/prisma";
import type { IncomingMessage, OutboundMessage } from "@/lib/channels/types";
import { createBookingUrl } from "@/lib/providers/booking";
import { verifyDocument } from "@/lib/providers/documents";
import { isValidSpanishId } from "@/lib/providers/identity";
import { advanceSearch, askHowToSearch, fullCatalog, isCatalogRequest } from "./property-search";
import { questionsFor, type Question } from "./questions";
import { computeScore, SCORE_THRESHOLD } from "./scoring";
import {
  clearSearchSession,
  findActiveApplication,
  findOrCreateCandidate,
  findPropertyByCode,
  getAnswers,
  saveAnswer,
  saveDocument,
  startApplication,
  updateApplication,
  updateCandidate,
  type ApplicationWithProperty,
} from "./store";

export interface BotReply {
  messages: OutboundMessage[];
  application: ApplicationWithProperty | null;
}

interface StepContext {
  application: ApplicationWithProperty;
  candidate: Candidate;
  message: IncomingMessage;
}

/**
 * Motor de la conversación, independiente del canal: lo usan tanto el webhook
 * de WhatsApp como el simulador web. Recibe un mensaje, avanza la solicitud
 * (IDENTITY → QUESTIONS → DOCUMENTS → DONE o REJECTED) y devuelve la respuesta.
 */
export async function handleIncomingMessage(message: IncomingMessage): Promise<BotReply> {
  const candidate = await findOrCreateCandidate(message.from);
  const application = await findActiveApplication(candidate.id);

  if (!application) return handleWithoutApplication(candidate, message);

  // Consultar el catálogo no interrumpe la solicitud en curso.
  if (isCatalogRequest(message.text)) return { messages: [await fullCatalog()], application };

  const context = { application, candidate, message };
  switch (application.state) {
    case ApplicationState.IDENTITY:
      return handleIdentity(context);
    case ApplicationState.QUESTIONS:
      return handleQuestions(context);
    case ApplicationState.DOCUMENTS:
      return handleDocuments(context);
    default:
      throw new Error(`Estado inesperado: ${application.state}`);
  }
}

async function handleWithoutApplication(candidate: Candidate, message: IncomingMessage): Promise<BotReply> {
  const property = await findPropertyByCode(message.text);
  if (!property) {
    const reply = isCatalogRequest(message.text)
      ? await askHowToSearch(message.from)
      : await advanceSearch(message.from, message.text, message.location);
    return { messages: [reply], application: null };
  }

  await clearSearchSession(message.from);
  const application = await startApplication(property.id, candidate.id);
  return {
    messages: [
      welcomeMessage(property),
      { text: "Para empezar, verifiquemos tu identidad. ¿Cuál es tu nombre completo?" },
    ],
    application,
  };
}

/** Dos pasos: primero el nombre (índice 0) y después el DNI o NIE (índice 1). */
async function handleIdentity({ application, candidate, message }: StepContext): Promise<BotReply> {
  const text = message.text.trim();

  if (application.currentQuestionIndex === 0) {
    if (!text) return { messages: [{ text: "Escríbeme tu nombre completo, por favor." }], application };
    await updateCandidate(candidate.id, { name: text });
    return {
      messages: [{ text: "Gracias. Ahora dime tu DNI o NIE." }],
      application: await updateApplication(application.id, { currentQuestionIndex: 1 }),
    };
  }

  if (!isValidSpanishId(text)) {
    return {
      messages: [
        { text: "Ese DNI o NIE no es válido. ¿Puedes escribirlo de nuevo? (DNI: 12345678Z, NIE: X1234567L)" },
      ],
      application,
    };
  }

  await updateCandidate(candidate.id, { dni: text.toUpperCase() });
  const [firstQuestion] = questionsFor(application.property.questionsJson);
  return {
    messages: [{ text: "Identidad verificada ✅" }, questionMessage(firstQuestion)],
    application: await updateApplication(application.id, {
      state: ApplicationState.QUESTIONS,
      currentQuestionIndex: 0,
    }),
  };
}

async function handleQuestions({ application, message }: StepContext): Promise<BotReply> {
  const questions = questionsFor(application.property.questionsJson);
  const question = questions[application.currentQuestionIndex];
  const answer = message.text.trim();

  if (application.pendingFollowUpFor) {
    // El texto de la pregunta de seguimiento depende de la respuesta anterior.
    const answers = await getAnswers(application.id);
    const previous = answers.find((a) => a.questionKey === application.pendingFollowUpFor);
    const followUp = question.followUp?.(previous?.value ?? "");
    if (followUp) await saveAnswer(application.id, followUp, answer);
  } else {
    await saveAnswer(application.id, question, answer);
    const followUp = question.followUp?.(answer);
    if (followUp) {
      return {
        messages: [questionMessage(followUp)],
        application: await updateApplication(application.id, { pendingFollowUpFor: question.key }),
      };
    }
  }

  const nextIndex = application.currentQuestionIndex + 1;
  if (nextIndex < questions.length) {
    return {
      messages: [questionMessage(questions[nextIndex])],
      application: await updateApplication(application.id, {
        currentQuestionIndex: nextIndex,
        pendingFollowUpFor: null,
      }),
    };
  }

  return {
    messages: [{ text: "Última cosa: envíame tu última nómina o justificante de ingresos (foto o documento)." }],
    application: await updateApplication(application.id, {
      state: ApplicationState.DOCUMENTS,
      pendingFollowUpFor: null,
    }),
  };
}

async function handleDocuments({ application, message }: StepContext): Promise<BotReply> {
  const { property } = application;
  const reference = message.mediaReference ?? message.text.trim();
  const documentStatus = await verifyDocument(reference);
  await saveDocument(application.id, reference, documentStatus);

  const score = computeScore(questionsFor(property.questionsJson), await getAnswers(application.id));
  const percentage = Math.round(score * 100);

  if (score < SCORE_THRESHOLD || documentStatus === "rejected") {
    return {
      messages: [
        {
          text:
            `Gracias por la información. De momento tu perfil (${percentage}% de encaje) no cumple los requisitos ` +
            `de esta vivienda: "${property.ownerRequirements}"`,
        },
      ],
      application: await updateApplication(application.id, { state: ApplicationState.REJECTED, score }),
    };
  }

  const bookingUrl = createBookingUrl(application.id);
  return {
    messages: [
      { text: `¡Perfecto! ✅ Tu perfil tiene un ${percentage}% de encaje.` },
      { text: `Reserva tu visita aquí: ${bookingUrl}` },
    ],
    application: await updateApplication(application.id, { state: ApplicationState.DONE, score, bookingUrl }),
  };
}

function questionMessage(question: Question): OutboundMessage {
  return {
    text: question.label,
    buttons: question.buttons?.map((title) => ({ id: title.toLowerCase(), title })),
  };
}

function welcomeMessage(property: Property): OutboundMessage {
  return {
    text:
      `¡Hola! 👋 Soy el asistente de Vivia. Has elegido *${property.title}* en ${property.neighborhood}.\n` +
      `${property.bedrooms} hab · ${property.sqm} m² · ${property.rentPrice} €/mes\n\n` +
      `${property.description}\n\n` +
      "Voy a hacerte unas preguntas rápidas para ver si encajas con lo que busca el propietario.",
  };
}

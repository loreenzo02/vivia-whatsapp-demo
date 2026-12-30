import { ApplicationState, type Prisma } from "@/app/generated/prisma";
import { db } from "@/lib/db";

export type ApplicationWithProperty = Prisma.ApplicationGetPayload<{ include: { property: true } }>;

export function findOrCreateCandidate(phone: string) {
  return db.candidate.upsert({ where: { phone }, update: {}, create: { phone } });
}

export function updateCandidate(id: string, data: Prisma.CandidateUpdateInput) {
  return db.candidate.update({ where: { id }, data });
}

export function listProperties() {
  return db.property.findMany({ orderBy: { createdAt: "asc" } });
}

/** Vivienda cuyo código aparece en cualquier parte del mensaje. */
export async function findPropertyByCode(text: string) {
  const properties = await listProperties();
  return properties.find((property) => text.toUpperCase().includes(property.code)) ?? null;
}

/** Solicitud en curso del candidato, si la hay, en cualquier vivienda. */
export function findActiveApplication(candidateId: string) {
  return db.application.findFirst({
    where: { candidateId, state: { notIn: [ApplicationState.DONE, ApplicationState.REJECTED] } },
    orderBy: { updatedAt: "desc" },
    include: { property: true },
  });
}

/** Empieza una solicitud. Si el candidato ya había aplicado a esa vivienda, la reinicia desde cero. */
export async function startApplication(propertyId: string, candidateId: string): Promise<ApplicationWithProperty> {
  const previous = { application: { propertyId, candidateId } };
  const [, , , application] = await db.$transaction([
    db.answer.deleteMany({ where: previous }),
    db.document.deleteMany({ where: previous }),
    db.booking.deleteMany({ where: previous }),
    db.application.upsert({
      where: { propertyId_candidateId: { propertyId, candidateId } },
      update: {
        state: ApplicationState.IDENTITY,
        currentQuestionIndex: 0,
        pendingFollowUpFor: null,
        score: null,
        bookingUrl: null,
      },
      create: { propertyId, candidateId },
      include: { property: true },
    }),
  ]);
  return application;
}

export function updateApplication(id: string, data: Prisma.ApplicationUpdateInput): Promise<ApplicationWithProperty> {
  return db.application.update({ where: { id }, data, include: { property: true } });
}

export function saveAnswer(applicationId: string, question: { key: string; label: string }, value: string) {
  return db.answer.upsert({
    where: { applicationId_questionKey: { applicationId, questionKey: question.key } },
    update: { value },
    create: { applicationId, questionKey: question.key, questionLabel: question.label, value },
  });
}

export function getAnswers(applicationId: string) {
  return db.answer.findMany({ where: { applicationId } });
}

export function saveDocument(applicationId: string, reference: string, status: string) {
  return db.document.create({ data: { applicationId, type: "payroll", reference, status } });
}

export function getSearchSession(candidatePhone: string) {
  return db.propertySearchSession.findUnique({ where: { candidatePhone } });
}

export function setSearchStep(candidatePhone: string, awaiting: "consent" | "query") {
  return db.propertySearchSession.upsert({
    where: { candidatePhone },
    update: { awaiting },
    create: { candidatePhone, awaiting },
  });
}

export function clearSearchSession(candidatePhone: string) {
  return db.propertySearchSession.deleteMany({ where: { candidatePhone } });
}

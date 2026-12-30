import type { Question } from "./questions";

/** Puntuación mínima (0-1) para ofrecer una visita. */
export const SCORE_THRESHOLD = 0.5;

/** Encaje del candidato con la vivienda, de 0 a 1. Lo que no ha contestado no suma. */
export function computeScore(questions: Question[], answers: { questionKey: string; value: string }[]): number {
  const valueByKey = new Map(answers.map((answer) => [answer.questionKey, answer.value]));
  const total = questions.reduce((sum, question) => {
    const value = valueByKey.get(question.key);
    return value === undefined ? sum : sum + question.score(value);
  }, 0);
  return Math.min(1, Math.max(0, total));
}

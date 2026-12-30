export interface Question {
  key: string;
  label: string;
  buttons?: string[];
  /** Puntos que aporta la respuesta, entre 0 y el máximo de la pregunta. Todas juntas suman 1. */
  score: (answer: string) => number;
  /** Pregunta extra según la respuesta, p. ej. cuántos de los ocupantes son adultos. */
  followUp?: (answer: string) => Question | null;
}

const YES_NO = ["Sí", "No"];

function isYes(answer: string): boolean {
  return /^s[ií]/i.test(answer.trim());
}

const QUESTIONS: Question[] = [
  {
    key: "occupants",
    label: "¿Cuántas personas viviríais en la vivienda?",
    score: (answer) => {
      const people = parseInt(answer, 10);
      if (Number.isNaN(people) || people <= 0) return 0;
      return people <= 4 ? 0.15 : 0.05;
    },
    followUp: (answer) => {
      const people = parseInt(answer, 10);
      if (Number.isNaN(people) || people < 2) return null;
      return {
        key: "occupantsAdults",
        label: `De esas ${people} personas, ¿cuántas son adultas?`,
        score: () => 0, // solo informativa
      };
    },
  },
  {
    key: "contractType",
    label: "¿Tenéis contrato indefinido?",
    buttons: YES_NO,
    score: (answer) => (isYes(answer) ? 0.35 : 0.1),
  },
  {
    key: "monthlyIncome",
    label: "¿Cuál es el ingreso neto mensual conjunto (€)?",
    score: (answer) => {
      const income = parseInt(answer.replace(/\D/g, ""), 10);
      if (Number.isNaN(income)) return 0;
      if (income >= 1500) return 0.35;
      return income >= 900 ? 0.2 : 0.05;
    },
  },
  {
    key: "pets",
    label: "¿Tenéis mascotas?",
    buttons: YES_NO,
    score: (answer) => (isYes(answer) ? 0.05 : 0.15),
  },
];

/** Preguntas de una vivienda, según las claves guardadas en `Property.questionsJson`. */
export function questionsFor(questionsJson: string): Question[] {
  const keys: string[] = JSON.parse(questionsJson);
  return QUESTIONS.filter((question) => keys.includes(question.key));
}

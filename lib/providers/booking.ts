const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const VISIT_TIMES = ["10:00", "17:30"];
const SLOTS_OFFERED = 6;

/** Enlace a la página de reserva de la propia app. */
export function createBookingUrl(applicationId: string): string {
  const baseUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${baseUrl}/booking/${applicationId}`;
}

/** Próximos huecos de visita, de lunes a viernes a partir de mañana. */
export function upcomingVisitSlots(from = new Date()): string[] {
  const slots: string[] = [];
  const day = new Date(from);
  while (slots.length < SLOTS_OFFERED) {
    day.setDate(day.getDate() + 1);
    if (day.getDay() === 0 || day.getDay() === 6) continue;
    const label = `${DAY_NAMES[day.getDay()]} ${day.getDate()}/${day.getMonth() + 1}`;
    slots.push(...VISIT_TIMES.map((time) => `${label} · ${time}`));
  }
  return slots.slice(0, SLOTS_OFFERED);
}

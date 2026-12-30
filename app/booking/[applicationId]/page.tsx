import { notFound } from "next/navigation";
import { ApplicationState } from "@/app/generated/prisma";
import { db } from "@/lib/db";
import { upcomingVisitSlots } from "@/lib/providers/booking";
import { bookSlot } from "./actions";

export default async function BookingPage({
  params,
}: {
  params: Promise<{ applicationId: string }>;
}) {
  const { applicationId } = await params;

  const application = await db.application.findUnique({
    where: { id: applicationId },
    include: { property: true, candidate: true, booking: true },
  });
  if (application?.state !== ApplicationState.DONE) notFound();

  const { property, candidate, booking } = application;

  if (booking) {
    return (
      <div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center px-6 py-10 text-center">
        <div className="w-full rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366]/15 text-3xl">
            ✅
          </div>
          <h1 className="mt-4 text-xl font-semibold text-zinc-900">Visita reservada</h1>
          <p className="mt-1 text-zinc-600">
            {property.title} · {property.neighborhood}
          </p>
          <div className="mx-auto mt-5 w-fit rounded-lg bg-zinc-50 px-5 py-3">
            <p className="text-xs uppercase tracking-wide text-zinc-400">Fecha y hora</p>
            <p className="text-lg font-semibold text-zinc-900">{booking.slot}</p>
          </div>
          <p className="mt-5 text-sm text-zinc-600">
            Te esperamos en {property.address}. Si necesitas cambiar el horario, escríbenos por WhatsApp.
          </p>
        </div>
      </div>
    );
  }

  const existingBookings = await db.booking.findMany({ where: { propertyId: property.id } });
  const takenSlots = new Set(existingBookings.map((b) => b.slot));
  const slots = upcomingVisitSlots();

  return (
    <div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center px-6 py-10">
      <div className="w-full overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="bg-gradient-to-br from-[#075e54] to-[#0a8f7c] px-6 py-8 text-white">
          <p className="text-3xl">🏠</p>
          <h1 className="mt-2 text-xl font-semibold">{property.title}</h1>
          <p className="text-sm text-white/80">{property.neighborhood}</p>
          <p className="mt-3 text-sm text-white/90">
            {property.address} · {property.bedrooms} hab · {property.sqm} m² · {property.rentPrice} €/mes
          </p>
        </div>

        <div className="px-6 py-6">
          <p className="text-sm text-zinc-600">
            Hola {candidate.name ?? "candidato/a"}, elige el horario que mejor te venga para visitar la vivienda:
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {slots.map((slot) => {
              const isTaken = takenSlots.has(slot);
              return (
                <form key={slot} action={bookSlot.bind(null, applicationId, slot)}>
                  <button
                    type="submit"
                    disabled={isTaken}
                    className="w-full rounded-lg border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:border-zinc-100 disabled:bg-zinc-50 disabled:text-zinc-300 enabled:border-zinc-300 enabled:text-zinc-800 enabled:hover:border-[#075e54] enabled:hover:bg-[#075e54]/5"
                  >
                    {slot}
                    {isTaken && <span className="block text-xs">ocupado</span>}
                  </button>
                </form>
              );
            })}
          </div>

          <p className="mt-6 text-xs text-zinc-400">
            Página de demo: en producción se conectaría a un calendario real.
          </p>
        </div>
      </div>
    </div>
  );
}

"use server";

import { redirect } from "next/navigation";
import { ApplicationState } from "@/app/generated/prisma";
import { db, isUniqueViolation } from "@/lib/db";
import { upcomingVisitSlots } from "@/lib/providers/booking";

/** Reserva una visita. Si el hueco se acaba de ocupar, la página se recarga y lo muestra así. */
export async function bookSlot(applicationId: string, slot: string) {
  const application = await db.application.findUnique({ where: { id: applicationId } });

  if (application?.state === ApplicationState.DONE && upcomingVisitSlots().includes(slot)) {
    try {
      await db.booking.create({ data: { applicationId, propertyId: application.propertyId, slot } });
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
    }
  }

  redirect(`/booking/${applicationId}`);
}

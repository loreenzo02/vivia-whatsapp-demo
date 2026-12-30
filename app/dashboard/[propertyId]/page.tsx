import Link from "next/link";
import { notFound } from "next/navigation";
import type { ApplicationState } from "@/app/generated/prisma";
import { db } from "@/lib/db";

const STATE_LABELS: Record<ApplicationState, string> = {
  IDENTITY: "Verificando identidad",
  QUESTIONS: "Respondiendo cuestionario",
  DOCUMENTS: "Enviando documentación",
  DONE: "Visita ofrecida",
  REJECTED: "Descartado",
};

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ propertyId: string }>;
}) {
  const { propertyId } = await params;

  const property = await db.property.findUnique({ where: { id: propertyId } });
  if (!property) notFound();

  const applications = await db.application.findMany({
    where: { propertyId },
    include: { candidate: true },
    orderBy: [{ score: "desc" }, { updatedAt: "desc" }],
  });

  return (
    <div className="mx-auto max-w-3xl flex-1 px-6 py-10">
      <Link href="/dashboard" className="text-sm text-blue-600 underline">
        ← Todas las viviendas
      </Link>
      <h1 className="mt-2 text-2xl font-semibold text-zinc-900">{property.title}</h1>
      <p className="font-mono text-xs text-zinc-500">{property.code}</p>
      <p className="text-zinc-600">
        {property.address}, {property.neighborhood}
      </p>
      <p className="mt-1 text-sm text-zinc-500">
        {applications.length} candidato{applications.length === 1 ? "" : "s"}
      </p>

      <div className="mt-6 overflow-hidden rounded-lg border border-zinc-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-100 text-zinc-600">
            <tr>
              <th className="px-4 py-2">Candidato</th>
              <th className="px-4 py-2">Teléfono</th>
              <th className="px-4 py-2">Estado</th>
              <th className="px-4 py-2">Encaje</th>
              <th className="px-4 py-2">Reserva</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => (
              <tr key={app.id} className="border-t border-zinc-200">
                <td className="px-4 py-2 font-medium text-zinc-900">
                  {app.candidate.name ?? "(sin nombre aún)"}
                </td>
                <td className="px-4 py-2 text-zinc-600">{app.candidate.phone}</td>
                <td className="px-4 py-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      app.state === "DONE"
                        ? "bg-green-100 text-green-700"
                        : app.state === "REJECTED"
                          ? "bg-red-100 text-red-700"
                          : "bg-zinc-100 text-zinc-700"
                    }`}
                  >
                    {STATE_LABELS[app.state]}
                  </span>
                </td>
                <td className="px-4 py-2 text-zinc-900">
                  {app.score !== null ? `${Math.round(app.score * 100)}%` : "—"}
                </td>
                <td className="px-4 py-2">
                  {app.bookingUrl ? (
                    <a href={app.bookingUrl} target="_blank" className="text-blue-600 underline">
                      Abrir
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
            {applications.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-zinc-400">
                  Todavía no hay candidatos. Prueba el flujo en{" "}
                  <Link href="/chat" className="text-blue-600 underline">
                    el simulador
                  </Link>
                  .
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

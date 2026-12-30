import Link from "next/link";
import { db } from "@/lib/db";

// Datos en vivo: sin esto, Next generaría la página una sola vez al compilar.
export const dynamic = "force-dynamic";

export default async function DashboardIndexPage() {
  const properties = await db.property.findMany({
    include: { _count: { select: { applications: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="mx-auto max-w-3xl flex-1 px-6 py-10">
      <h1 className="text-2xl font-semibold text-zinc-900">Viviendas</h1>
      <p className="mt-1 text-sm text-zinc-500">Selecciona una vivienda para ver sus candidatos.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {properties.map((p) => (
          <Link
            key={p.id}
            href={`/dashboard/${p.id}`}
            className="rounded-lg border border-zinc-200 p-4 hover:border-zinc-400 hover:shadow-sm"
          >
            <p className="font-mono text-xs text-zinc-500">{p.code}</p>
            <p className="mt-1 font-medium text-zinc-900">{p.title}</p>
            <p className="text-sm text-zinc-600">{p.neighborhood}</p>
            <p className="mt-2 text-sm text-zinc-500">
              {p.bedrooms} hab · {p.sqm} m² · {p.rentPrice} €/mes
            </p>
            <p className="mt-2 text-xs text-zinc-400">
              {p._count.applications} candidato{p._count.applications === 1 ? "" : "s"}
            </p>
          </Link>
        ))}
        {properties.length === 0 && (
          <p className="text-zinc-400">No hay viviendas todavía — ejecuta npm run setup.</p>
        )}
      </div>
    </div>
  );
}

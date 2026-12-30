import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 bg-zinc-50 px-6 text-center">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">Vivia</h1>
        <p className="mt-2 max-w-md text-zinc-600">
          Bot de WhatsApp para alquileres: ayuda a encontrar vivienda, filtra al candidato y le ofrece una visita.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/chat" className="rounded-full bg-[#075e54] px-6 py-3 font-medium text-white hover:bg-[#0a6f61]">
          Probar el bot
        </Link>
        <Link
          href="/dashboard"
          className="rounded-full border border-zinc-300 bg-white px-6 py-3 font-medium text-zinc-800 hover:border-zinc-500"
        >
          Panel del propietario
        </Link>
      </div>
    </main>
  );
}

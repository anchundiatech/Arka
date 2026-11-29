import Link from "next/link";
import { Navbar } from "@/components/ui/Navbar";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-base-200">
      <Navbar />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <section className="rounded-xl border border-base-300 bg-base-100 p-6 sm:p-10">
          <span className="inline-block rounded bg-base-200 px-3 py-1 font-mono text-xs font-medium text-slate-700">
            ARKA · MVP en Solana Devnet
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-base-content sm:text-4xl">
            Bóvedas de protección financiera en USDC
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700">
            Reserva fondos en USDC con umbrales climáticos verificables y
            habilita retiros seguros para tus beneficiarios registrados cuando
            se active la condición configurada.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/login"
              className="btn btn-primary min-h-11 px-6 text-sm font-semibold"
            >
              Ingresar con correo
            </Link>
            <Link
              href="/dashboard"
              className="btn btn-outline min-h-11 border-base-300 px-6 text-sm font-medium text-base-content hover:bg-base-200"
            >
              Ir al panel
            </Link>
            <Link
              href="/claim"
              className="btn btn-outline min-h-11 border-primary px-6 text-sm font-semibold text-primary hover:bg-base-200"
            >
              Cobrar como beneficiario
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

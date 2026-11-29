import Link from "next/link";
import { Navbar } from "@/components/ui/Navbar";

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main
        id="main"
        className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-10 sm:px-6 sm:pt-16"
      >
        <section className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-16">
          <div>
            <p className="eyebrow">Resguardo programable · Solana Devnet</p>
            <h1 className="mt-5 max-w-3xl font-display text-4xl leading-[1.05] tracking-[-0.03em] sm:text-6xl">
              El ahorro que espera a que llueva.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-base-content/75">
              Reserva fondos en USDC con umbrales climáticos verificables.
              Cuando se cumple la condición, tus beneficiarios registrados
              pueden retirar su participación sin intervención manual.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/login"
                className="btn btn-primary min-h-12 px-6 text-sm font-semibold"
              >
                Ingresar con correo
              </Link>
              <Link
                href="/dashboard"
                className="btn btn-outline min-h-12 border-base-300 px-6 text-sm"
              >
                Ir al panel
              </Link>
              <Link
                href="/claim"
                className="mt-1 font-semibold text-primary underline decoration-base-300 underline-offset-4 sm:ml-2"
              >
                Cobrar como beneficiario →
              </Link>
            </div>
          </div>

          <aside className="ruled-paper rounded-box border border-base-300 bg-base-100 p-6 sm:p-8">
            <p className="eyebrow">Anatomía de una bóveda</p>
            <ol className="mt-5 divide-y divide-base-300 border-y border-base-300">
              {[
                {
                  step: "01",
                  title: "Reserva",
                  detail: "USDC en una cuenta de bóveda en Devnet.",
                },
                {
                  step: "02",
                  title: "Disparador",
                  detail: "Lluvia acumulada sobre el umbral y la ventana.",
                },
                {
                  step: "03",
                  title: "Cobro",
                  detail: "Cada beneficiario retira su porcentaje asignado.",
                },
              ].map((item) => (
                <li
                  key={item.step}
                  className="flex gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <span className="font-mono text-xs font-semibold text-primary">
                    {item.step}
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-semibold">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-sm text-base-content/70">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </aside>
        </section>

        <section className="mt-16 grid gap-px overflow-hidden rounded-box border border-base-300 bg-base-300 sm:grid-cols-3">
          {[
            {
              label: "Moneda de resguardo",
              value: "USDC",
              detail: "Devnet · SPL Token",
            },
            {
              label: "Condición verificable",
              value: "mm / días",
              detail: "Umbral y ventana configurables",
            },
            {
              label: "Beneficiarios",
              value: "Porcentajes",
              detail: "Hasta el 100 % asignado",
            },
          ].map((item) => (
            <div key={item.label} className="bg-base-100 p-6">
              <p className="eyebrow">{item.label}</p>
              <p className="tabular mt-3 font-display text-2xl font-semibold">
                {item.value}
              </p>
              <p className="mt-1 text-sm text-base-content/65">{item.detail}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Navbar } from "@/components/ui/Navbar";
import { HeroWaves } from "@/components/home/HeroWaves";

const CREATE_FUND_HREF = "/login?next=%2Forg%2Fcrear";

const iconProps = {
  viewBox: "0 0 24 24",
  className: "h-6 w-6",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const STEPS: { title: string; detail: string; icon: ReactNode }[] = [
  {
    title: "Se prepara el fondo",
    detail: "Una organización reúne el dinero antes de la temporada de lluvias.",
    icon: (
      <svg {...iconProps}>
        <rect x="3.5" y="6" width="17" height="13" rx="2" />
        <circle cx="12" cy="12.5" r="3" />
        <path d="M7 6V4.5h10V6" />
      </svg>
    ),
  },
  {
    title: "La lluvia lo activa",
    detail: "Datos climáticos oficiales confirman la emergencia, sin trámites.",
    icon: (
      <svg {...iconProps}>
        <path d="M7 15a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 8.5a3.5 3.5 0 0 1 0 6.5" />
        <path d="M8 18.5 7 21M12 18.5 11 21M16 18.5 15 21" />
      </svg>
    ),
  },
  {
    title: "Cada familia recibe su parte",
    detail: "El apoyo llega directo para volver a sembrar.",
    icon: (
      <svg {...iconProps}>
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
      </svg>
    ),
  },
];

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main id="main" className="flex-1">
        {/* Hero con olas en movimiento */}
        <section className="relative overflow-hidden bg-primary text-primary-content">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,color-mix(in_oklab,var(--color-primary-content)_14%,transparent),transparent_60%)]"
          />
          <div className="relative mx-auto flex min-h-[78vh] w-full max-w-6xl flex-col justify-center px-4 pt-16 pb-52 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-content/70">
              Protección climática para comunidades agrícolas
            </p>
            <h1 className="mt-5 max-w-3xl font-display text-4xl leading-[1.05] tracking-[-0.03em] sm:text-6xl lg:text-7xl">
              Cuando llega El Niño, la ayuda ya está lista.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-primary-content/80 sm:text-lg">
              ARKA prepara fondos de emergencia antes del desastre y los entrega
              automáticamente a las familias agricultoras cuando ocurre.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href={CREATE_FUND_HREF}
                className="btn min-h-12 border-0 bg-base-100 px-7 text-sm font-semibold text-primary hover:bg-base-200"
              >
                Crear un fondo
              </Link>
              <Link
                href="/beneficiario"
                className="btn btn-outline min-h-12 border-primary-content/40 px-7 text-sm text-primary-content hover:border-primary-content hover:bg-primary-content/10"
              >
                Soy agricultor
              </Link>
            </div>
          </div>
          <HeroWaves />
        </section>

        {/* Cómo funciona */}
        <section
          aria-labelledby="como-funciona-heading"
          className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20"
        >
          <h2
            id="como-funciona-heading"
            className="text-center font-display text-3xl font-semibold sm:text-4xl"
          >
            Así funciona
          </h2>
          <ol className="mt-12 grid gap-10 text-center sm:grid-cols-3 sm:gap-8">
            {STEPS.map((item, index) => (
              <li key={item.title} className="flex flex-col items-center">
                <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                  {item.icon}
                  <span className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-content">
                    {index + 1}
                  </span>
                </span>
                <h3 className="mt-5 font-display text-xl font-semibold">{item.title}</h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-base-content/70">
                  {item.detail}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Para quién */}
        <section
          aria-label="Elige tu camino"
          className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6"
        >
          <div className="grid gap-5 md:grid-cols-2">
            <Link
              href={CREATE_FUND_HREF}
              className="group rounded-box border border-base-300 bg-base-100 p-7 transition-colors hover:border-primary"
            >
              <p className="eyebrow">Organizaciones</p>
              <p className="mt-3 font-display text-2xl font-semibold">
                Protege a tu comunidad
              </p>
              <p className="mt-2 text-sm text-base-content/70">
                Crea un fondo, define cuándo se activa y registra a las familias.
              </p>
              <span className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                Crear un fondo
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
              </span>
            </Link>

            <Link
              href="/beneficiario"
              className="group rounded-box border border-base-300 bg-base-100 p-7 transition-colors hover:border-primary"
            >
              <p className="eyebrow">Agricultores y familias</p>
              <p className="mt-3 font-display text-2xl font-semibold">
                Consulta tu apoyo
              </p>
              <p className="mt-2 text-sm text-base-content/70">
                Entra con tu correo. No instalas nada ni necesitas saber de tecnología.
              </p>
              <span className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                Ver mis apoyos
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
              </span>
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-base-300 bg-base-100">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-base-content/65 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2.5">
            <Image
              src="/logos/isotipo-arka-256.png"
              alt=""
              width={28}
              height={28}
              className="h-7 w-7"
            />
            <span className="font-display text-base font-semibold text-base-content">ARKA</span>
          </div>
          <p>Modo prueba · Los montos no son dinero real.</p>
        </div>
      </footer>
    </div>
  );
}

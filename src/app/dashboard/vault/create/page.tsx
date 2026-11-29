"use client";

import Link from "next/link";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Navbar } from "@/components/ui/Navbar";
import { CreateVaultForm } from "@/components/vault/CreateVaultForm";

export default function CreateVaultPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <AuthGuard>
        <main
          id="main"
          className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-4 py-8 sm:px-6 sm:py-12"
        >
          <header className="flex flex-wrap items-end justify-between gap-4 border-b border-base-300 pb-6">
            <div>
              <p className="eyebrow">Nueva bóveda · Solana Devnet</p>
              <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
                Crear bóveda de protección
              </h1>
              <p className="mt-3 max-w-2xl text-sm text-base-content/70">
                Define la región, el umbral de precipitación y la ventana de
                medición que activará los cobros.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
            >
              Volver al panel
            </Link>
          </header>

          <CreateVaultForm />
        </main>
      </AuthGuard>
    </div>
  );
}

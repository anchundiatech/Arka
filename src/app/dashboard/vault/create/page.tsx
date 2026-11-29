"use client";

import Link from "next/link";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Navbar } from "@/components/ui/Navbar";
import { CreateVaultForm } from "@/components/vault/CreateVaultForm";

export default function CreateVaultPage() {
  return (
    <div className="flex min-h-screen flex-col bg-base-200">
      <Navbar />
      <AuthGuard>
        <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-8 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-base-content">
                Crear bóveda de protección
              </h1>
              <p className="mt-1 text-sm text-slate-700">
                Configura la región y el umbral de precipitación acumulada en
                Solana Devnet.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="btn btn-outline min-h-11 border-base-300 px-4 text-sm text-base-content"
            >
              Volver al panel
            </Link>
          </div>

          <CreateVaultForm />
        </main>
      </AuthGuard>
    </div>
  );
}

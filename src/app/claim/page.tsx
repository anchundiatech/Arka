"use client";

import { Navbar } from "@/components/ui/Navbar";
import { BeneficiaryClaimList } from "@/components/claim/BeneficiaryClaimList";

export default function ClaimPage() {
  return (
    <div className="flex min-h-screen flex-col bg-base-200">
      <Navbar />
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <header className="rounded-xl border border-base-300 bg-base-100 p-5">
          <span className="inline-block rounded bg-base-200 px-2.5 py-1 font-mono text-xs font-medium text-slate-700">
            Solana Devnet · USDC
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-base-content">
            Cobro de beneficiario
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            Consulta el estado de las bóvedas asignadas a tu cuenta y retira tu
            participación en USDC cuando el evento climático esté activado.
          </p>
        </header>

        <BeneficiaryClaimList />
      </main>
    </div>
  );
}

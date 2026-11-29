import type { Metadata } from "next";
import { Navbar } from "@/components/ui/Navbar";
import { BeneficiaryClaimList } from "@/components/claim/BeneficiaryClaimList";

export const metadata: Metadata = {
  title: "Cobro de beneficiario",
};

export default function ClaimPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main
        id="main"
        className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-12"
      >
        <header className="border-b border-base-300 pb-6">
          <p className="eyebrow">Beneficiarios · Solana Devnet · USDC</p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
            Cobro de beneficiario
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-base-content/70">
            Consulta las bóvedas asignadas a tu cuenta Solana y retira tu
            participación cuando el evento climático esté activado.
          </p>
        </header>

        <BeneficiaryClaimList />
      </main>
    </div>
  );
}

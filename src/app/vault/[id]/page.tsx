import { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/ui/Navbar";
import { VaultDetailClient } from "@/components/vault/VaultDetailClient";

export const metadata: Metadata = {
  title: "Bóveda",
  description: "Detalle, aportes y beneficiarios de una bóveda de emergencia ARKA.",
};

export default function VaultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main
        id="main"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12"
      >
        <Suspense
          fallback={
            <div
              role="status"
              className="flex min-h-40 items-center justify-center gap-3 rounded-box border border-base-300 bg-base-100 p-6"
            >
              <span
                className="loading loading-spinner loading-md text-primary"
                aria-hidden="true"
              />
              <span className="text-sm text-base-content/70">
                Cargando la bóveda...
              </span>
            </div>
          }
        >
          {params.then(({ id }) => (
            <VaultDetailClient vaultAddress={id} />
          ))}
        </Suspense>
      </main>
    </div>
  );
}

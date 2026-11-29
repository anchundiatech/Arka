import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Navbar } from "@/components/ui/Navbar";
import { VaultDetailClient } from "@/components/vault/VaultDetailClient";

export const metadata: Metadata = {
  title: "Detalle de bóveda",
};

export default function VaultDetailPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <AuthGuard>
        <main
          id="main"
          className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-12"
        >
          <Link
            href="/dashboard"
            className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
          >
            ← Volver al panel
          </Link>
          <Suspense
            fallback={
              <div
                role="status"
                aria-live="polite"
                className="flex min-h-40 items-center justify-center gap-3 rounded-box border border-base-300 bg-base-100 p-6"
              >
                <span
                  className="loading loading-spinner loading-md text-primary"
                  aria-hidden="true"
                />
                <span className="text-sm text-base-content/70">
                  Cargando bóveda...
                </span>
              </div>
            }
          >
            <VaultDetailClient />
          </Suspense>
        </main>
      </AuthGuard>
    </div>
  );
}

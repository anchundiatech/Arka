import { Suspense } from "react";
import Link from "next/link";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Navbar } from "@/components/ui/Navbar";
import { VaultDetailClient } from "@/components/vault/VaultDetailClient";

export default function VaultDetailPage() {
  return (
    <div className="flex min-h-screen flex-col bg-base-200">
      <Navbar />
      <AuthGuard>
        <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6">
          <div>
            <Link
              href="/dashboard"
              className="btn btn-outline min-h-11 border-base-300 px-4 text-sm text-base-content"
            >
              Volver al panel
            </Link>
          </div>
          <Suspense
            fallback={
              <div className="flex min-h-40 items-center justify-center rounded-xl border border-base-300 bg-base-100 p-6">
                <span
                  className="loading loading-spinner loading-md text-primary"
                  aria-hidden="true"
                />
                <span className="ml-3 text-sm text-slate-700">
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

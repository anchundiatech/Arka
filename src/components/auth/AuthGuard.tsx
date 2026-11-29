"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useArkaAuth } from "@/hooks/useArkaAuth";

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { configured, configStatus, isAuthenticated } = useArkaAuth();

  useEffect(() => {
    if (!configured) {
      return;
    }
    if (configStatus !== "loading" && !isAuthenticated) {
      router.replace("/login");
    }
  }, [configStatus, configured, isAuthenticated, router]);

  if (!configured) {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded-xl border border-warning bg-base-100 p-6">
          <h1 className="text-xl font-semibold text-base-content">
            Configuración de Pollar pendiente
          </h1>
          <p className="mt-2 text-sm text-slate-700">
            Para proteger el acceso por correo electrónico, agrega{" "}
            <code className="rounded bg-base-200 px-1.5 py-0.5 font-mono text-xs">
              NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY
            </code>{" "}
            en tu archivo <code className="font-mono text-xs">.env.local</code>.
          </p>
          <div className="mt-5">
            <Link
              href="/login"
              className="btn btn-primary min-h-11 px-5 text-sm font-semibold"
            >
              Ir a inicio de sesión
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (configStatus === "loading" || !isAuthenticated) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-12">
        <div className="flex items-center gap-3 rounded-lg border border-base-300 bg-base-100 px-6 py-4">
          <span
            className="loading loading-spinner loading-md text-primary"
            aria-hidden="true"
          />
          <span className="text-sm text-slate-700">
            Verificando sesión...
          </span>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}

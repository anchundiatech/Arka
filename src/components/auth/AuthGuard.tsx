"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useArkaAuth } from "@/hooks/useArkaAuth";
import { useDevnetSigner } from "@/hooks/useDevnetSigner";

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { configured, configStatus, isAuthenticated } = useArkaAuth();
  const { connected, connecting } = useDevnetSigner();

  const hasSession = isAuthenticated || connected;
  const checkingPollar = !connected && configured && configStatus === "loading";
  const isChecking = connecting || checkingPollar;

  useEffect(() => {
    if (isChecking || hasSession) {
      return;
    }
    if (configured || !connecting) {
      const next = pathname && pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
    }
  }, [configured, connecting, hasSession, isChecking, pathname, router]);

  if (!configured && !connected && !connecting) {
    return (
      <main
        id="main"
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-12"
      >
        <div role="alert" className="alert alert-soft alert-warning alert-vertical items-start gap-3 p-6">
          <h1 className="font-display text-2xl font-semibold">
            Configuración de Pollar pendiente
          </h1>
          <p className="text-sm text-base-content/75">
            Para proteger el acceso por correo electrónico, agrega{" "}
            <code className="rounded-field bg-base-200 px-1.5 py-0.5 font-mono text-xs">
              NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY
            </code>{" "}
            en tu archivo <code className="font-mono text-xs">.env.local</code>, o inicia sesión con tu billetera digital.
          </p>
          <Link
            href="/login"
            className="btn btn-primary min-h-11 px-5 text-sm font-semibold"
          >
            Ir a inicio de sesión
          </Link>
        </div>
      </main>
    );
  }

  if (isChecking || !hasSession) {
    return (
      <main
        id="main"
        className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-12"
      >
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-field border border-base-300 bg-base-100 px-6 py-4"
        >
          <span
            className="loading loading-spinner loading-md text-primary"
            aria-hidden="true"
          />
          <span className="text-sm text-base-content/70">
            Verificando sesión...
          </span>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}

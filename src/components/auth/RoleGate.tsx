"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useArkaRole, type ArkaRole } from "@/hooks/useArkaRole";
import { useArkaSigner } from "@/hooks/useArkaSigner";
import { DevnetSignerCard } from "@/components/solana/DevnetSignerCard";
import { shortenAddress } from "@/lib/solana/signer";
import { HOME_BY_ROLE, ONBOARDING_PATH, ROLE_LABEL } from "./role-ui";

/**
 * Muestra el contenido solo a los roles permitidos. Debe ir dentro de
 * `AuthGuard` (asume que ya hay sesión). Si la persona aún no eligió rol, la
 * lleva a la bienvenida; si su rol no tiene acceso, explica por qué y le
 * ofrece ir a su panel.
 */
export function RoleGate({
  allow,
  children,
}: {
  allow: readonly ArkaRole[];
  children: ReactNode;
}) {
  const router = useRouter();
  const { role, loading, needsOnboarding, error } = useArkaRole();
  const { address } = useArkaSigner();
  const adminOnly = allow.length === 1 && allow[0] === "admin";

  useEffect(() => {
    // En /admin no se pasa por la bienvenida: el admin se reconoce por su billetera.
    if (!loading && needsOnboarding && !adminOnly) {
      router.replace(ONBOARDING_PATH);
    }
  }, [adminOnly, loading, needsOnboarding, router]);

  if (loading || (needsOnboarding && !adminOnly)) {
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
            Cargando tu perfil...
          </span>
        </div>
      </main>
    );
  }

  if (error && !role) {
    return (
      <main
        id="main"
        className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-12"
      >
        <div role="alert" className="alert alert-soft alert-error alert-vertical items-start gap-3 p-6">
          <span className="font-semibold">No pudimos cargar tu perfil</span>
          <span className="text-sm text-base-content/75">{error}</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn btn-outline min-h-11 border-base-300 text-sm"
          >
            Reintentar
          </button>
        </div>
      </main>
    );
  }

  // El administrador se reconoce solo por la billetera administradora del
  // contrato: si no está conectada, se ofrece conectarla aquí mismo.
  if (adminOnly && role !== "admin") {
    return (
      <main
        id="main"
        className="mx-auto w-full max-w-2xl flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-12"
      >
        <section className="border-b border-base-300 pb-6">
          <p className="eyebrow">Administración</p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight">
            Conecta la billetera administradora
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-base-content/70">
            Esta sección solo se abre con la billetera registrada como
            administradora de ARKA. Iniciar sesión con correo no es suficiente.
          </p>
          {address && (
            <div role="alert" className="alert alert-soft alert-warning mt-4 text-sm">
              <span>
                La billetera conectada ({shortenAddress(address, 4)}) no es la
                administradora. Desconéctala y conecta la correcta.
              </span>
            </div>
          )}
        </section>
        <DevnetSignerCard />
      </main>
    );
  }

  if (!role || !allow.includes(role)) {
    const home = role ? HOME_BY_ROLE[role] : "/";
    return (
      <main
        id="main"
        className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-12"
      >
        <section className="card card-border border-base-300 bg-base-100">
          <div className="card-body gap-4 p-6 sm:p-8">
            <p className="eyebrow">Acceso restringido</p>
            <h1 className="font-display text-3xl font-semibold tracking-tight">
              Esta sección no está disponible para tu perfil
            </h1>
            <p className="text-sm leading-relaxed text-base-content/70">
              {role
                ? `Entraste como ${ROLE_LABEL[role].toLowerCase()}. Esta página es solo para: ${allow
                    .map((item) => ROLE_LABEL[item].toLowerCase())
                    .join(" o ")}.`
                : "Tu perfil no tiene acceso a esta página."}
            </p>
            <Link
              href={home}
              className="btn btn-primary min-h-11 self-start px-5 text-sm font-semibold"
            >
              Ir a mi panel
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return <>{children}</>;
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useArkaAuth } from "@/hooks/useArkaAuth";
import { useDevnetSigner } from "@/hooks/useDevnetSigner";
import { EmailLoginForm } from "@/components/auth/EmailLoginForm";
import { Navbar } from "@/components/ui/Navbar";
import { homeForRole } from "@/components/auth/role-ui";
import { useArkaRole } from "@/hooks/useArkaRole";

/**
 * Lee `?next=` (solo rutas internas, para evitar redirecciones abiertas).
 * Devuelve null si no hay un destino explícito.
 */
function readRedirectTarget(): string | null {
  if (typeof window === "undefined") return null;
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/login")) {
    return null;
  }
  return next;
}

export default function LoginPage() {
  const router = useRouter();
  const {
    isAuthenticated,
    solanaAdapters,
    loginWithSolana,
    errorMessage,
    lastLoginProvider,
  } = useArkaAuth();
  const {
    connected,
    connecting,
    availableWallets,
    connectWallet,
    walletError,
  } = useDevnetSigner();
  const [showAdvanced, setShowAdvanced] = useState(false);
  // Error del último intento de entrar con billetera vía Pollar (no con correo).
  const pollarWalletError =
    lastLoginProvider && lastLoginProvider !== "email" ? errorMessage : null;
  const advancedOpen = showAdvanced || Boolean(pollarWalletError);
  const { role, loading: loadingRole, needsOnboarding } = useArkaRole();

  useEffect(() => {
    if (!(isAuthenticated || connected) || loadingRole) return;
    // Un destino explícito gana; si no, cada rol va a su panel (o a elegir rol).
    router.replace(readRedirectTarget() ?? homeForRole(role, needsOnboarding));
  }, [connected, isAuthenticated, loadingRole, needsOnboarding, role, router]);

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main
        id="main"
        className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-12 sm:px-6"
      >
        <section className="card card-border border-base-300 bg-base-100">
          <div className="card-body gap-6 p-6 sm:p-8">
            <div className="border-b border-base-300 pb-6">
              <p className="eyebrow">Acceso con tu correo</p>
              <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
                Ingresa a ARKA
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-base-content/70">
                Entra con tu correo para ver tus bóvedas o tus apoyos
                asignados. Para mover dinero (aportar, registrar o cobrar)
                te pediremos conectar una billetera digital gratuita.
              </p>
            </div>

            <EmailLoginForm />

            <div className="border-t border-base-300 pt-5">
              {advancedOpen ? (
                <div className="space-y-6">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced(false)}
                    className="text-xs font-semibold text-base-content/60 underline underline-offset-4"
                  >
                    Ocultar opciones avanzadas
                  </button>

                  <div>
                    <h2 className="text-sm font-semibold text-base-content">
                      Conectar mi billetera digital
                    </h2>
                    <p className="mt-1 text-xs text-base-content/75">
                      Para organizaciones que ya administran su propia
                      billetera (Phantom, Solflare u otra extensión).
                    </p>

                    {walletError && (
                      <div
                        role="alert"
                        className="alert alert-soft alert-error mt-3 text-sm"
                      >
                        {walletError}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2">
                      {availableWallets.length === 0 ? (
                        <p className="rounded-field border border-base-300 bg-base-200 p-3 text-xs text-base-content/75">
                          No encontramos una billetera digital (como Phantom o
                          Solflare) en este navegador.
                        </p>
                      ) : (
                        availableWallets.map((item) => (
                          <button
                            key={item.name}
                            type="button"
                            disabled={connecting}
                            onClick={() => void connectWallet(item.name)}
                            className="btn btn-outline min-h-11 border-base-300 bg-base-100 px-4 text-sm font-medium text-base-content hover:bg-base-200"
                          >
                            {connecting
                              ? "Conectando..."
                              : `Conectar ${item.name}`}
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <h2 className="text-sm font-semibold text-base-content">
                      Entrar con mi billetera a través de Pollar
                    </h2>
                    <p className="mt-1 text-xs text-base-content/75">
                      Pollar usará esa billetera para confirmar tus
                      operaciones.
                    </p>
                    {pollarWalletError && (
                      <div
                        role="alert"
                        className="alert alert-soft alert-error mt-3 text-sm"
                      >
                        {pollarWalletError}
                      </div>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {solanaAdapters.length === 0 ? (
                        <p className="rounded-field border border-base-300 bg-base-200 p-3 text-xs text-base-content/75">
                          No hay billeteras disponibles en Pollar en este
                          navegador.
                        </p>
                      ) : (
                        solanaAdapters.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => loginWithSolana(item.id)}
                            className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
                          >
                            {`Entrar con ${item.label}`}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAdvanced(true)}
                  className="text-sm font-semibold text-primary underline decoration-base-300 underline-offset-4"
                >
                  ¿Tu organización usa su propia billetera digital? Opciones
                  avanzadas
                </button>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

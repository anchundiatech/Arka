"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useArkaAuth } from "@/hooks/useArkaAuth";
import { useDevnetSigner } from "@/hooks/useDevnetSigner";
import { EmailLoginForm } from "@/components/auth/EmailLoginForm";
import { Navbar } from "@/components/ui/Navbar";

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated } = useArkaAuth();
  const {
    connected,
    connecting,
    availableWallets,
    connectWallet,
    walletError,
  } = useDevnetSigner();

  useEffect(() => {
    if (isAuthenticated || connected) {
      router.replace("/dashboard");
    }
  }, [connected, isAuthenticated, router]);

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
              <p className="eyebrow">Acceso · Solana Devnet · USDC</p>
              <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
                Ingresa a ARKA
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-base-content/70">
                Protege tus ahorros con una condición climática verificable y
                habilita el cobro a tus beneficiarios cuando se cumpla.
              </p>
            </div>

            <EmailLoginForm />

            <div className="border-t border-base-300 pt-6">
              <h2 className="text-sm font-semibold text-base-content">
                O entra directamente con tu wallet de organización
              </h2>
              <p className="mt-1 text-xs text-base-content/75">
                Si ya administras una organización registrada en Solana Devnet,
                conecta tu wallet para ir directo al panel.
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
                    No se detectaron extensiones Solana (como Phantom o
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
                      {connecting ? "Conectando..." : `Conectar ${item.name}`}
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

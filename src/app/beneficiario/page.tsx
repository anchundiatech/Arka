"use client";

import { useState } from "react";
import { Navbar } from "@/components/ui/Navbar";
import { EmailLoginForm } from "@/components/auth/EmailLoginForm";
import { BeneficiaryClaimList } from "@/components/claim/BeneficiaryClaimList";
import { useArkaAuth } from "@/hooks/useArkaAuth";
import { useArkaSigner } from "@/hooks/useArkaSigner";
import { useClaim } from "@/hooks/useClaim";
import { useDevnetSigner } from "@/hooks/useDevnetSigner";

export default function BeneficiaryPage() {
  const { isAuthenticated } = useArkaAuth();
  const walletSigner = useDevnetSigner();
  const claim = useClaim();
  const { address } = useArkaSigner();
  const [showWalletOption, setShowWalletOption] = useState(false);

  const hasAnySession = isAuthenticated || walletSigner.connected;

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main
        id="main"
        className="mx-auto w-full max-w-2xl flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-12"
      >
        <section className="border-b border-base-300 pb-6">
          <p className="eyebrow">Para agricultores y familias</p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
            Mis apoyos
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-base-content/70">
            Entra con el correo que tu organización registró para ti. Aquí verás
            tus apoyos y, si se confirma una emergencia climática en tu zona,
            el dinero que recibiste. No tienes que instalar nada.
          </p>
        </section>

        {!hasAnySession ? (
          <section className="card card-border border-base-300 bg-base-100">
            <div className="card-body gap-6 p-6 sm:p-8">
              <EmailLoginForm />

              <div className="border-t border-base-300 pt-5">
                {showWalletOption ? (
                  <div className="space-y-3">
                    <p className="text-sm font-medium text-base-content">
                      Conectar mi billetera digital
                    </p>
                    {walletSigner.availableWallets.length === 0 ? (
                      <p className="rounded-field border border-base-300 bg-base-200 p-3 text-xs text-base-content/75">
                        No encontramos una billetera digital (Phantom o
                        Solflare) en este navegador. Puedes seguir usando tu
                        correo.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {walletSigner.availableWallets.map((item) => (
                          <button
                            key={item.name}
                            type="button"
                            disabled={walletSigner.connecting}
                            onClick={() =>
                              void walletSigner.connectWallet(item.name)
                            }
                            className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
                          >
                            {walletSigner.connecting
                              ? "Conectando..."
                              : `Conectar ${item.name}`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowWalletOption(true)}
                    className="text-sm font-semibold text-primary underline decoration-base-300 underline-offset-4"
                  >
                    ¿Te registraron con una billetera digital? Conéctala aquí
                  </button>
                )}
              </div>
            </div>
          </section>
        ) : (
          <BeneficiaryClaimList
            configured={claim.configured}
            isAuthenticated={isAuthenticated}
            walletAddress={address ?? claim.walletAddress}
            walletName={walletSigner.walletName}
            availableWallets={walletSigner.availableWallets}
            connecting={walletSigner.connecting}
            connectWallet={walletSigner.connectWallet}
            disconnectWallet={walletSigner.disconnectWallet}
            claim={claim}
          />
        )}
      </main>
    </div>
  );
}

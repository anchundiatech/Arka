"use client";

import { useState } from "react";
import { useArkaSigner } from "@/hooks/useArkaSigner";
import { useDevnetSigner } from "@/hooks/useDevnetSigner";
import { getPublicConfig } from "@/lib/config/env";
import { getExplorerAddressUrl } from "@/lib/config/constants";
import { shortenAddress } from "@/lib/solana/signer";

/**
 * Tarjeta de firmante. Si la sesión de correo con Pollar ya puede firmar
 * (wallet embebida, passkey o externa vía Pollar), no hay nada que conectar:
 * solo se confirma que está activa. Conectar una wallet manual (Phantom,
 * Solflare) queda como opción avanzada, para organizaciones que prefieren
 * administrar su propia wallet en vez de la que Pollar les asigna.
 */
export function DevnetSignerCard() {
  const { source, address: arkaAddress } = useArkaSigner();
  const [showManualWallet, setShowManualWallet] = useState(false);

  const signingWithPollar = source === "pollar";

  if (signingWithPollar && !showManualWallet) {
    const { solanaNetwork } = getPublicConfig();
    return (
      <section
        aria-labelledby="devnet-signer-heading"
        className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Tu cuenta</p>
            <h2
              id="devnet-signer-heading"
              className="mt-1 font-display text-2xl font-semibold"
            >
              Todo listo para operar
            </h2>
            <p className="mt-2 text-sm text-base-content/70">
              Tu billetera está conectada a tu sesión. La usarás para confirmar
              cada movimiento de dinero.
            </p>
          </div>
          <span className="badge badge-sm badge-soft badge-success">
            Activa
          </span>
        </div>

        {arkaAddress && (
          <a
            href={getExplorerAddressUrl(arkaAddress, solanaNetwork)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block text-xs text-primary underline underline-offset-4"
            title={arkaAddress}
          >
            Ver el registro público de tu cuenta
            <span aria-hidden="true"> ↗</span>
            <span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
        )}

        <div className="mt-4 border-t border-base-300 pt-4">
          <button
            type="button"
            onClick={() => setShowManualWallet(true)}
            className="text-xs font-semibold text-base-content/60 underline underline-offset-4"
          >
            Usar otra billetera
          </button>
        </div>
      </section>
    );
  }

  return (
    <ManualWalletSignerCard
      showBackToPollar={signingWithPollar}
      onBackToPollar={() => setShowManualWallet(false)}
    />
  );
}

function ManualWalletSignerCard({
  showBackToPollar,
  onBackToPollar,
}: {
  showBackToPollar: boolean;
  onBackToPollar: () => void;
}) {
  const {
    connected,
    connecting,
    address,
    walletName,
    solBalance,
    loadingBalance,
    availableWallets,
    connectWallet,
    disconnectWallet,
    refreshSolBalance,
    signTestState,
    runDevnetSignTest,
    walletError,
  } = useDevnetSigner();

  const { solanaNetwork } = getPublicConfig();

  return (
    <section
      aria-labelledby="devnet-signer-heading"
      className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Confirmar operaciones</p>
          <h2
            id="devnet-signer-heading"
            className="mt-1 font-display text-2xl font-semibold"
          >
            Conecta tu billetera digital
          </h2>
          <p className="mt-2 text-sm text-base-content/70">
            Tu correo te identifica; la billetera confirma cada movimiento de
            dinero (crear bóvedas, aportar, registrar beneficiarios).
          </p>
        </div>

        <span
          className={`badge badge-sm ${connected ? "badge-soft badge-success" : "badge-ghost"}`}
        >
          {connected ? "Conectada" : "No conectada"}
        </span>
      </div>

      {showBackToPollar && (
        <button
          type="button"
          onClick={onBackToPollar}
          className="mt-3 text-xs font-semibold text-base-content/60 underline underline-offset-4"
        >
          ← Volver a usar solo mi correo
        </button>
      )}

      {walletError && (
        <div role="alert" className="alert alert-soft alert-error mt-4">
          <span>{walletError}</span>
        </div>
      )}

      {!connected ? (
        <div className="mt-5 space-y-3">
          {availableWallets.length === 0 ? (
            <div className="rounded-field border border-base-300 bg-base-200 p-4 text-sm text-base-content/70">
              No encontramos una billetera en este navegador. Instala{" "}
              <a
                href="https://phantom.com/download"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-primary underline underline-offset-4"
              >
                Phantom
                <span className="sr-only"> (se abre en una pestaña nueva)</span>
              </a>{" "}
              (es gratis, toma 2 minutos) y recarga esta página.
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              {availableWallets.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  disabled={connecting}
                  onClick={() => void connectWallet(item.name)}
                  className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
                >
                  {connecting ? "Conectando..." : `Conectar ${item.name}`}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="grid gap-4 rounded-field border border-base-300 bg-base-200 p-4 sm:grid-cols-2">
            <div>
              <p className="eyebrow">Billetera</p>
              {address && (
                <a
                  href={getExplorerAddressUrl(address, solanaNetwork)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block font-mono text-sm font-semibold text-primary underline underline-offset-4"
                >
                  {walletName ?? "Solana"} · {shortenAddress(address, 6)}
                  <span aria-hidden="true"> ↗</span>
                  <span className="sr-only"> (se abre en una pestaña nueva)</span>
                </a>
              )}
            </div>

            <div>
              <p className="eyebrow">Saldo para comisiones (SOL)</p>
              <div
                className="mt-1 flex flex-wrap items-center gap-3"
                aria-live="polite"
              >
                <span className="tabular font-mono text-sm font-semibold">
                  {loadingBalance
                    ? "Consultando..."
                    : solBalance !== null
                      ? `${solBalance.toFixed(4)} SOL`
                      : "No disponible"}
                </span>
                <button
                  type="button"
                  onClick={() => void refreshSolBalance()}
                  disabled={loadingBalance}
                  className="btn btn-ghost btn-sm min-h-11 px-3 text-xs"
                >
                  Actualizar
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={signTestState.status === "signing"}
              onClick={() => void runDevnetSignTest()}
              className="btn btn-primary min-h-11 px-5 text-sm font-semibold"
            >
              {signTestState.status === "signing" ? (
                <>
                  <span
                    className="loading loading-spinner loading-sm"
                    aria-hidden="true"
                  />
                  Probando...
                </>
              ) : (
                "Probar conexión"
              )}
            </button>

            <button
              type="button"
              onClick={() => void disconnectWallet()}
              className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
            >
              Desconectar
            </button>
          </div>

          {signTestState.status === "error" && signTestState.error && (
            <div role="alert" className="alert alert-soft alert-error">
              <span>{signTestState.error}</span>
            </div>
          )}

          {signTestState.status === "success" && signTestState.signature && (
            <div
              role="status"
              className="alert alert-soft alert-success alert-vertical items-start gap-1"
            >
              <span className="font-semibold">
                Tu billetera funciona correctamente.
              </span>
              {signTestState.explorerUrl && (
                <a
                  href={signTestState.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-primary underline underline-offset-4"
                >
                  Ver comprobante
                  <span aria-hidden="true"> ↗</span>
                  <span className="sr-only"> (se abre en una pestaña nueva)</span>
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

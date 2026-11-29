"use client";

import { useDevnetSigner } from "@/hooks/useDevnetSigner";
import { getPublicConfig } from "@/lib/config/env";
import { getExplorerAddressUrl } from "@/lib/config/constants";
import { shortenAddress } from "@/lib/solana/signer";

export function DevnetSignerCard() {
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
          <p className="eyebrow">Firmante · Solana Devnet</p>
          <h2
            id="devnet-signer-heading"
            className="mt-1 font-display text-2xl font-semibold"
          >
            Cuenta firmante
          </h2>
          <p className="mt-2 text-sm text-base-content/70">
            Necesaria para aprobar las operaciones del contrato mientras
            mantienes tu sesión de correo con Pollar.
          </p>
        </div>

        <span
          className={`badge badge-sm ${connected ? "badge-soft badge-success" : "badge-ghost"}`}
        >
          {connected ? "Conectada" : "Sin conectar"}
        </span>
      </div>

      {walletError && (
        <div role="alert" className="alert alert-soft alert-error mt-4">
          <span>{walletError}</span>
        </div>
      )}

      {!connected ? (
        <div className="mt-5 space-y-3">
          {availableWallets.length === 0 ? (
            <div className="rounded-field border border-base-300 bg-base-200 p-4 text-sm text-base-content/70">
              No se detectó una extensión compatible (Phantom o Solflare).
              Instálala en modo Devnet y recarga la página.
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
              <p className="eyebrow">Proveedor</p>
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
              <p className="eyebrow">Saldo disponible (SOL Devnet)</p>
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
                  Firmando en Devnet...
                </>
              ) : (
                "Probar firma en Devnet"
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
                Firma y confirmación exitosas en Solana Devnet
              </span>
              <span className="tabular break-all font-mono text-xs text-base-content/70">
                {signTestState.signature}
              </span>
              {signTestState.explorerUrl && (
                <a
                  href={signTestState.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-primary underline underline-offset-4"
                >
                  Ver transacción en Solana Explorer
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

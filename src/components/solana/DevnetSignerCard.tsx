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
      className="rounded-xl border border-base-300 bg-base-100 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="devnet-signer-heading"
            className="text-lg font-semibold text-base-content"
          >
            Cuenta firmante en Solana Devnet
          </h2>
          <p className="mt-1 text-sm text-slate-700">
            Necesaria para aprobar las operaciones del contrato en Devnet
            mientras mantienes tu sesión de correo con Pollar.
          </p>
        </div>

        <span
          className={`badge min-h-7 px-3 text-xs font-medium ${
            connected ? "badge-success text-success-content" : "badge-ghost"
          }`}
        >
          {connected ? "Conectada" : "Sin conectar"}
        </span>
      </div>

      {walletError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-error bg-red-50 p-3 text-sm text-error"
        >
          {walletError}
        </div>
      )}

      {!connected ? (
        <div className="mt-5 space-y-3">
          {availableWallets.length === 0 ? (
            <div className="rounded-lg border border-base-300 bg-base-200 p-4 text-sm text-slate-700">
              No se detectó una extensión compatible (como Phantom o Solflare)
              en este navegador. Instala una extensión Solana en modo Devnet y
              recarga la página.
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              {availableWallets.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  disabled={connecting}
                  onClick={() => void connectWallet(item.name)}
                  className="btn btn-outline min-h-11 border-base-300 bg-base-100 px-4 text-sm font-medium text-base-content hover:bg-base-200"
                >
                  {connecting ? "Conectando..." : `Conectar ${item.name}`}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="grid gap-3 rounded-lg border border-base-300 bg-base-200 p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
                Proveedor ({walletName ?? "Estándar"})
              </p>
              {address && (
                <a
                  href={getExplorerAddressUrl(address, solanaNetwork)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex min-h-11 items-center font-mono text-sm font-medium text-primary underline underline-offset-4"
                >
                  {shortenAddress(address, 6)}
                </a>
              )}
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
                Saldo disponible (SOL Devnet)
              </p>
              <div className="mt-1 flex min-h-11 items-center gap-3">
                <span className="font-mono text-sm font-semibold text-base-content">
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
                  className="btn btn-ghost btn-sm min-h-11 px-3 text-xs text-slate-700"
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
              className="btn btn-outline min-h-11 border-base-300 px-4 text-sm text-base-content"
            >
              Desconectar
            </button>
          </div>

          {signTestState.status === "error" && signTestState.error && (
            <div
              role="alert"
              className="rounded-lg border border-error bg-red-50 p-3 text-sm text-error"
            >
              {signTestState.error}
            </div>
          )}

          {signTestState.status === "success" && signTestState.signature && (
            <div
              role="status"
              className="rounded-lg border border-success bg-green-50 p-4 text-sm text-base-content"
            >
              <p className="font-semibold text-success">
                Firma y confirmación exitosas en Solana Devnet
              </p>
              <p className="mt-1 break-all font-mono text-xs text-slate-700">
                {signTestState.signature}
              </p>
              {signTestState.explorerUrl && (
                <a
                  href={signTestState.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
                >
                  Ver transacción en Solana Explorer
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

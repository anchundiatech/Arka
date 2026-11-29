"use client";

import { useBeneficiaryClaims } from "@/hooks/useBeneficiaryClaims";
import { useDevnetSigner } from "@/hooks/useDevnetSigner";
import {
  formatBaseUnitsToUsdc,
  formatBpsAsPercent,
} from "@/lib/solana/amounts";
import { shortenAddress } from "@/lib/solana/signer";
import { ClaimStatusBadge } from "@/components/ui/StatusBadge";
import { TxFeedbackBanner } from "@/components/ui/TxFeedbackBanner";
import { BeneficiaryEmailLinkCard } from "./BeneficiaryEmailLinkCard";

export function BeneficiaryClaimList() {
  const {
    availableWallets,
    connecting,
    connectWallet,
    disconnectWallet,
    walletName,
  } = useDevnetSigner();

  const {
    configured,
    connected,
    walletAddress,
    loading,
    error,
    items,
    claimingVaultAddress,
    claimTx,
    refresh,
    executeClaim,
  } = useBeneficiaryClaims();

  if (!configured) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-warning bg-base-100 p-5 text-sm"
      >
        <p className="font-semibold text-warning">Configuración incompleta</p>
        <p className="mt-1 text-slate-700">
          Falta configurar <code className="font-mono text-xs">NEXT_PUBLIC_PROGRAM_ID</code>{" "}
          en <code className="font-mono text-xs">.env.local</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-base-300 bg-base-100 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-base-content">
              Cuenta de cobro del beneficiario
            </h2>
            <p className="mt-1 text-sm text-slate-700">
              {connected && walletAddress
                ? `Conectada (${walletName ?? "Solana"}): ${shortenAddress(walletAddress, 6)}`
                : "Conecta la cuenta Solana registrada como beneficiaria para consultar y cobrar tus fondos."}
            </p>
          </div>

          {connected ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void refresh()}
                disabled={loading}
                className="btn btn-outline min-h-11 border-base-300 px-4 text-sm text-base-content"
              >
                Actualizar
              </button>
              <button
                type="button"
                onClick={() => void disconnectWallet()}
                className="btn btn-outline min-h-11 border-base-300 px-4 text-sm text-base-content"
              >
                Cambiar cuenta
              </button>
            </div>
          ) : (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              {availableWallets.length === 0 ? (
                <p className="rounded-lg border border-base-300 bg-base-200 p-3 text-sm text-slate-700">
                  Abre esta página desde el navegador de Phantom/Solflare en tu
                  teléfono o instala una extensión compatible.
                </p>
              ) : (
                availableWallets.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    disabled={connecting}
                    onClick={() => void connectWallet(item.name)}
                    className="btn btn-primary min-h-11 w-full px-5 text-sm font-semibold sm:w-auto"
                  >
                    {connecting ? "Conectando..." : `Conectar ${item.name}`}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </section>

      <TxFeedbackBanner
        state={claimTx}
        loadingText="Procesando cobro USDC en Solana Devnet..."
      />

      {connected && walletAddress && (
        <BeneficiaryEmailLinkCard walletAddress={walletAddress} />
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-error bg-red-50 p-4 text-sm text-error"
        >
          {error}
        </div>
      )}

      {connected && loading && (
        <div className="flex min-h-32 items-center justify-center rounded-xl border border-base-300 bg-base-100 p-6">
          <span
            className="loading loading-spinner loading-md text-primary"
            aria-hidden="true"
          />
          <span className="ml-3 text-sm text-slate-700">
            Buscando tus bóvedas asignadas...
          </span>
        </div>
      )}

      {connected && !loading && items.length === 0 && (
        <div className="rounded-xl border border-base-300 bg-base-100 p-6 text-center text-sm text-slate-700">
          No encontramos bóvedas asociadas a esta dirección en Solana Devnet.
        </div>
      )}

      {connected && !loading && items.length > 0 && (
        <div className="space-y-4">
          {items.map((entry) => {
            const vaultAddr = entry.vault.address.toBase58();
            const isClaimingThis =
              claimTx.status === "loading" && claimingVaultAddress === vaultAddr;

            return (
              <article
                key={entry.beneficiary.address.toBase58()}
                className="rounded-xl border border-base-300 bg-base-100 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-slate-600">
                      Bóveda #{entry.vault.vaultId.toString()} · Región{" "}
                      {entry.vault.regionId}
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-base-content">
                      {formatBaseUnitsToUsdc(entry.estimatedShareBaseUnits)}{" "}
                      USDC
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-700">
                      Participación:{" "}
                      {formatBpsAsPercent(entry.beneficiary.shareBps)}
                    </p>
                  </div>

                  <ClaimStatusBadge
                    vaultStatus={entry.vault.status}
                    claimed={entry.beneficiary.claimed}
                  />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-base-300 pt-4 text-xs sm:text-sm">
                  <div>
                    <dt className="text-slate-600">Condición climática</dt>
                    <dd className="mt-0.5 font-medium text-base-content">
                      Umbral {entry.vault.thresholdMm} mm ({entry.vault.windowDays}{" "}
                      días)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-600">Última lectura</dt>
                    <dd className="mt-0.5 font-medium text-base-content">
                      {entry.vault.lastReadingAt > 0
                        ? `${entry.vault.lastReadingMm} mm`
                        : "Pendiente"}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5">
                  {entry.beneficiary.claimed ? (
                    <p className="rounded-lg border border-success bg-green-50 p-3 text-center text-sm font-medium text-success">
                      Ya retiraste tu participación de esta bóveda.
                    </p>
                  ) : entry.vault.status !== "triggered" ? (
                    <p className="rounded-lg border border-base-300 bg-base-200 p-3 text-sm text-slate-700">
                      Esta bóveda sigue en resguardo. El cobro se habilitará
                      cuando la lluvia acumulada alcance {entry.vault.thresholdMm}{" "}
                      mm.
                    </p>
                  ) : (
                    <button
                      type="button"
                      disabled={!entry.canClaim || claimTx.status === "loading"}
                      onClick={() => void executeClaim(entry.vault)}
                      className="btn btn-primary min-h-12 w-full text-base font-semibold"
                    >
                      {isClaimingThis ? (
                        <>
                          <span
                            className="loading loading-spinner loading-sm"
                            aria-hidden="true"
                          />
                          Cobrando fondos...
                        </>
                      ) : (
                        `Cobrar ${formatBaseUnitsToUsdc(entry.estimatedShareBaseUnits)} USDC`
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

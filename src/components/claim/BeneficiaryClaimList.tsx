"use client";

import {
  formatBaseUnitsToUsdc,
  formatBpsAsPercent,
} from "@/lib/solana/amounts";
import { shortenAddress } from "@/lib/solana/signer";
import { readVaultAlias } from "@/lib/solana/vault-aliases";
import { ClaimStatusBadge } from "@/components/ui/StatusBadge";
import { TxFeedbackBanner } from "@/components/ui/TxFeedbackBanner";
import type { AvailableWalletOption } from "@/hooks/useDevnetSigner";
import type { UseClaimResult } from "@/hooks/useClaim";
import { BeneficiaryEmailLinkCard } from "./BeneficiaryEmailLinkCard";

export interface BeneficiaryClaimListProps {
  configured: boolean;
  walletAddress: string | null;
  walletName: string | null;
  availableWallets: AvailableWalletOption[];
  connecting: boolean;
  connectWallet: (name: AvailableWalletOption["name"]) => Promise<void>;
  disconnectWallet: () => Promise<void>;
  claim: UseClaimResult;
}

export function BeneficiaryClaimList({
  configured,
  walletAddress,
  walletName,
  availableWallets,
  connecting,
  connectWallet,
  disconnectWallet,
  claim,
}: BeneficiaryClaimListProps) {
  const {
    connected,
    loading,
    error,
    items,
    claimingVaultAddress,
    claimTx,
    refresh,
    executeClaim,
  } = claim;

  if (!configured) {
    return (
      <div role="alert" className="alert alert-soft alert-warning alert-vertical items-start gap-2">
        <span className="font-semibold">Configuración incompleta</span>
        <span className="text-sm text-base-content/75">
          Falta configurar{" "}
          <code className="font-mono text-xs">NEXT_PUBLIC_PROGRAM_ID</code> en{" "}
          <code className="font-mono text-xs">.env.local</code>.
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Cuenta de cobro</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">
              Beneficiario
            </h2>
            <p className="mt-2 text-sm text-base-content/70">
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
                className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
              >
                {loading ? "Actualizando..." : "Actualizar"}
              </button>
              <button
                type="button"
                onClick={() => void disconnectWallet()}
                className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
              >
                Cambiar cuenta
              </button>
            </div>
          ) : (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              {availableWallets.length === 0 ? (
                <p className="rounded-field border border-base-300 bg-base-200 p-3 text-sm text-base-content/70">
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
        <div role="alert" className="alert alert-soft alert-error">
          <span>{error}</span>
        </div>
      )}

      {connected && loading && (
        <div
          role="status"
          aria-live="polite"
          className="flex min-h-32 items-center justify-center gap-3 rounded-box border border-base-300 bg-base-100 p-6"
        >
          <span
            className="loading loading-spinner loading-md text-primary"
            aria-hidden="true"
          />
          <span className="text-sm text-base-content/70">
            Buscando tus bóvedas asignadas...
          </span>
        </div>
      )}

      {connected && !loading && items.length === 0 && (
        <div className="rounded-box border border-base-300 bg-base-100 p-6 text-center text-sm text-base-content/70">
          No encontramos bóvedas asociadas a esta dirección en Solana Devnet.
        </div>
      )}

      {connected && !loading && items.length > 0 && (
        <div className="space-y-4">
          {items.map((entry) => {
            const vaultAddr = entry.vault.address.toBase58();
            const alias = readVaultAlias(vaultAddr);
            const isClaimingThis =
              claimTx.status === "loading" && claimingVaultAddress === vaultAddr;

            return (
              <article
                key={entry.beneficiary.address.toBase58()}
                className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow">
                      {alias ?? `Bóveda #${entry.vault.vaultId.toString()}`} · Zona{" "}
                      {entry.vault.regionId}
                    </p>
                    <h3 className="tabular mt-2 font-display text-3xl font-semibold">
                      {formatBaseUnitsToUsdc(entry.estimatedShareBaseUnits)}{" "}
                      <span className="font-mono text-sm">USDC</span>
                    </h3>
                    <p className="tabular mt-1 text-xs text-base-content/70">
                      Participación: {formatBpsAsPercent(entry.beneficiary.shareBps)}
                    </p>
                  </div>

                  <ClaimStatusBadge
                    vaultStatus={entry.vault.status}
                    claimed={entry.beneficiary.claimed}
                  />
                </div>

                <div
                  role="status"
                  aria-live="polite"
                  className="mt-4 rounded-field border border-base-300 bg-base-200 p-3 text-sm"
                >
                  <span className="font-semibold">
                    {entry.claimWindow.label}
                  </span>
                  {entry.claimWindow.closesAt && (
                    <span className="tabular mt-1 block text-xs text-base-content/70">
                      Cierre:{" "}
                      {new Date(entry.claimWindow.closesAt * 1000).toLocaleString(
                        "es-EC",
                        { dateStyle: "medium", timeStyle: "short" },
                      )}
                    </span>
                  )}
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-base-300 pt-4 text-sm">
                  <div>
                    <dt className="text-xs text-base-content/60">
                      Condición climática
                    </dt>
                    <dd className="tabular mt-1 font-medium">
                      Umbral {entry.vault.thresholdMm} mm (
                      {entry.vault.windowDays} días)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-base-content/60">Última lectura</dt>
                    <dd className="tabular mt-1 font-medium">
                      {entry.vault.lastReadingAt > 0
                        ? `${entry.vault.lastReadingMm} mm`
                        : "Pendiente"}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5">
                  {entry.beneficiary.claimed ? (
                    <div className="alert alert-soft alert-success">
                      <span>
                        Ya retiraste tu participación de esta bóveda.
                      </span>
                    </div>
                  ) : entry.claimWindow.status === "pending" ? (
                    <div className="alert alert-soft alert-info">
                      <span>
                        Esta bóveda sigue en resguardo. El cobro se habilitará
                        cuando la lluvia acumulada alcance{" "}
                        {entry.vault.thresholdMm} mm.
                      </span>
                    </div>
                  ) : entry.claimWindow.status === "closed" ? (
                    <div className="alert alert-soft alert-warning">
                      <span>
                        La ventana de seguridad para esta bóveda ya cerró.
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <button
                        type="button"
                        disabled={!entry.canClaim || claimTx.status === "loading"}
                        onClick={() => void executeClaim(entry.vault)}
                        className="btn btn-primary min-h-12 w-full text-sm font-semibold"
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
                      {!entry.canClaim && (
                        <p className="text-xs text-base-content/70">
                          El cobro requiere una ventana abierta, participación
                          mayor que cero y saldo disponible en la bóveda.
                        </p>
                      )}
                    </div>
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

"use client";

import { useState } from "react";
import Link from "next/link";
import { VaultStatusBadge } from "@/components/ui/StatusBadge";
import { TxFeedbackBanner } from "@/components/ui/TxFeedbackBanner";
import type { SolanaCluster } from "@/lib/config/constants";
import {
  getExplorerAddressUrl,
  getExplorerTxUrl,
} from "@/lib/config/constants";
import { formatBaseUnitsToUsdc } from "@/lib/solana/amounts";
import { shortenAddress } from "@/lib/solana/signer";
import { readVaultAlias } from "@/lib/solana/vault-aliases";
import type { UseVaultResult } from "@/hooks/useVault";
import type { BeneficiaryProfileDTO } from "@/hooks/useBeneficiaryDirectory";
import { DepositForm } from "./DepositForm";
import { BeneficiaryList } from "./BeneficiaryList";
import { AddBeneficiaryForm } from "./AddBeneficiaryForm";

function formatUnixTimestamp(ts: number): string {
  if (ts <= 0) return "Sin registro";
  return new Date(ts * 1000).toLocaleString("es-EC", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export interface VaultDetailViewProps extends UseVaultResult {
  solanaNetwork: SolanaCluster;
  profilesByWallet: Map<string, BeneficiaryProfileDTO>;
}

export function VaultDetailView({
  loading,
  error,
  vault,
  vaultTokenBalanceBaseUnits,
  beneficiaries,
  recentSignatures,
  userUsdcBalanceBaseUnits,
  hasUserUsdcAta,
  isAuthority,
  depositTx,
  beneficiaryTx,
  closeTx,
  refresh,
  submitDeposit,
  submitAddBeneficiary,
  submitCloseVault,
  solanaNetwork,
  profilesByWallet,
}: VaultDetailViewProps) {
  const [confirmClose, setConfirmClose] = useState(false);
  const alias = vault ? readVaultAlias(vault.address.toBase58()) : null;

  const handleClose = async () => {
    const ok = await submitCloseVault();
    if (ok) {
      setConfirmClose(false);
    }
  };

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-40 items-center justify-center gap-3 rounded-box border border-base-300 bg-base-100 p-6"
      >
        <span
          className="loading loading-spinner loading-md text-primary"
          aria-hidden="true"
        />
        <span className="text-sm text-base-content/70">
          Consultando bóveda en Solana Devnet...
        </span>
      </div>
    );
  }

  if (closeTx.status === "success" && !vault) {
    return (
      <section className="alert alert-soft alert-success alert-vertical items-start gap-4 p-6">
        <p className="font-display text-2xl font-semibold">
          Bóveda cerrada
        </p>
        <p className="text-sm text-base-content/75">
          {closeTx.successMessage ??
            "La bóveda se cerró y el saldo fue reembolsado en Solana Devnet."}
        </p>
        {closeTx.signature && (
          <p className="tabular break-all font-mono text-xs text-base-content/70">
            Firma: {closeTx.signature}
          </p>
        )}
        <Link
          href="/org"
          className="btn btn-outline min-h-11 border-primary px-5 text-sm font-semibold text-primary"
        >
          Volver al panel de organización
        </Link>
      </section>
    );
  }

  if (error || !vault) {
    return (
      <div role="alert" className="alert alert-soft alert-error alert-vertical items-start gap-4 p-6">
        <p className="font-semibold">
          {error ?? "No se encontró la bóveda solicitada."}
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void refresh()}
            className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
          >
            Reintentar
          </button>
          <Link
            href="/org"
            className="btn btn-primary min-h-11 px-5 text-sm font-semibold"
          >
            Volver al panel de organización
          </Link>
        </div>
      </div>
    );
  }

  const canAddOrClose = isAuthority && vault.status === "active";
  const allClaimedOnTriggered =
    vault.status === "triggered" &&
    vault.claimedCount >= vault.beneficiaryCount &&
    isAuthority;

  return (
    <div className="space-y-6">
      <section className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">
              {alias ?? `Bóveda #${vault.vaultId.toString()}`} · Zona{" "}
              {vault.regionId}
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">
              Detalle de bóveda
            </h1>
            <a
              href={getExplorerAddressUrl(
                vault.address.toBase58(),
                solanaNetwork,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block font-mono text-xs text-primary underline underline-offset-4"
            >
              PDA: {shortenAddress(vault.address.toBase58(), 8)}
              <span aria-hidden="true"> ↗</span>
              <span className="sr-only"> (se abre en una pestaña nueva)</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <VaultStatusBadge status={vault.status} />
            <button
              type="button"
              onClick={() => void refresh()}
              className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
            >
              Actualizar
            </button>
          </div>
        </div>

        <dl className="mt-6 grid gap-px border border-base-300 bg-base-300 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-base-100 p-4">
            <dt className="eyebrow">Saldo real on-chain</dt>
            <dd className="tabular mt-2 font-display text-2xl font-semibold">
              {formatBaseUnitsToUsdc(vaultTokenBalanceBaseUnits)}
              <span className="ml-1 font-mono text-xs">USDC</span>
            </dd>
          </div>
          <div className="bg-base-100 p-4">
            <dt className="eyebrow">Total depositado</dt>
            <dd className="tabular mt-2 font-display text-2xl font-semibold">
              {formatBaseUnitsToUsdc(vault.totalDeposited)}
              <span className="ml-1 font-mono text-xs">USDC</span>
            </dd>
          </div>
          <div className="bg-base-100 p-4">
            <dt className="eyebrow">Regla de activación</dt>
            <dd className="tabular mt-2 font-display text-2xl font-semibold">
              {vault.thresholdMm} mm
              <span className="ml-1 text-sm font-normal text-base-content/65">
                en {vault.windowDays} días
              </span>
            </dd>
          </div>
          <div className="bg-base-100 p-4">
            <dt className="eyebrow">Lectura actual</dt>
            <dd className="tabular mt-2 text-sm font-semibold">
              {vault.lastReadingAt > 0 ? (
                <>
                  {vault.lastReadingMm} mm
                  <span className="block text-xs font-normal text-base-content/65">
                    {formatUnixTimestamp(vault.lastReadingAt)}
                  </span>
                </>
              ) : (
                "Sin reportes del oráculo"
              )}
            </dd>
          </div>
        </dl>

        {vault.status === "triggered" && (
          <div role="status" className="alert alert-soft alert-warning mt-4 alert-vertical items-start gap-2">
            <span className="font-semibold">
              Evento climático activado ({formatUnixTimestamp(vault.triggeredAt)})
            </span>
            <span className="text-sm text-base-content/75">
              Los beneficiarios registrados pueden ingresar a{" "}
              <Link href="/beneficiario" className="font-semibold text-primary underline underline-offset-4">
                Cobrar fondos
              </Link>{" "}
              para retirar su participación en USDC.
            </span>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <DepositForm
          disabled={vault.status !== "active"}
          userUsdcBalanceBaseUnits={userUsdcBalanceBaseUnits}
          hasUserUsdcAta={hasUserUsdcAta}
          txState={depositTx}
          onDeposit={submitDeposit}
        />

        {isAuthority ? (
          <AddBeneficiaryForm
            disabled={!canAddOrClose}
            currentTotalBps={vault.totalSharesBps}
            existingWallets={beneficiaries.map((b) => b.wallet.toBase58())}
            txState={beneficiaryTx}
            onAddBeneficiary={submitAddBeneficiary}
          />
        ) : (
          <section className="rounded-box border border-base-300 bg-base-100 p-5 text-sm">
            <p className="eyebrow">Permisos</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">
              Registro de beneficiarios
            </h2>
            <p className="mt-2 text-base-content/70">
              Solo la cuenta creadora (
              <code className="font-mono text-xs">
                {shortenAddress(vault.authority.toBase58(), 6)}
              </code>
              ) puede registrar beneficiarios o cerrar la bóveda. Cualquier
              persona puede aportar USDC mientras esté activa.
            </p>
          </section>
        )}
      </div>

      <BeneficiaryList
        vault={vault}
        vaultTokenBalanceBaseUnits={vaultTokenBalanceBaseUnits}
        beneficiaries={beneficiaries}
        profilesByWallet={profilesByWallet}
      />

      {(canAddOrClose || allClaimedOnTriggered) && (
        <section className="space-y-4 rounded-box border border-base-300 bg-base-100 p-5 sm:p-6">
          <div>
            <p className="eyebrow">Operación irreversible</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">
              Cerrar y recuperar saldo
            </h2>
            <p className="mt-2 text-sm text-base-content/70">
              {vault.status === "active"
                ? "Puedes cerrar la bóveda y recuperar el saldo USDC restante mientras siga activa."
                : "Todos los beneficiarios ya cobraron; puedes cerrar la cuenta de la bóveda."}
            </p>
          </div>

          <TxFeedbackBanner
            state={closeTx}
            loadingText="Cerrando bóveda en Solana Devnet..."
          />

          {confirmClose ? (
            <div role="alert" className="alert alert-soft alert-error alert-vertical items-start gap-3">
              <span className="font-semibold">
                ¿Cerrar la bóveda #{vault.vaultId.toString()}? Esta acción no se
                puede deshacer.
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={closeTx.status === "loading"}
                  onClick={() => void handleClose()}
                  className="btn btn-error min-h-11 px-5 text-sm font-semibold"
                >
                  {closeTx.status === "loading"
                    ? "Cerrando bóveda..."
                    : "Sí, cerrar bóveda"}
                </button>
                <button
                  type="button"
                  disabled={closeTx.status === "loading"}
                  onClick={() => setConfirmClose(false)}
                  className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={closeTx.status === "loading"}
              onClick={() => setConfirmClose(true)}
              className="btn btn-outline min-h-11 border-error px-5 text-sm font-semibold text-error"
            >
              Cerrar bóveda
            </button>
          )}
        </section>
      )}

      <section className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6">
        <p className="eyebrow">Devnet</p>
        <h2 className="mt-1 font-display text-2xl font-semibold">
          Actividad reciente
        </h2>
        {recentSignatures.length === 0 ? (
          <p className="mt-2 text-sm text-base-content/70">
            Sin transacciones registradas aún.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-base-300 border-t border-base-300 text-sm">
            {recentSignatures.map((item) => (
              <li
                key={item.signature}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <a
                  href={getExplorerTxUrl(item.signature, solanaNetwork)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-mono text-xs text-primary underline underline-offset-4"
                >
                  {shortenAddress(item.signature, 10)}
                  <span aria-hidden="true"> ↗</span>
                  <span className="sr-only"> (se abre en una pestaña nueva)</span>
                </a>
                <span className="tabular text-xs text-base-content/70">
                  {item.failed ? "Fallida · " : "Confirmada · "}
                  {item.blockTime
                    ? formatUnixTimestamp(item.blockTime)
                    : "Reciente"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

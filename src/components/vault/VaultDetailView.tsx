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
          Cargando la bóveda...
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
            "La bóveda se cerró y el saldo restante volvió a tu cuenta."}
        </p>
        <Link
          href="/org"
          className="btn btn-outline min-h-11 border-primary px-5 text-sm font-semibold text-primary"
        >
          Volver a mis bóvedas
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
            Volver a mis bóvedas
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
              title={vault.address.toBase58()}
              className="mt-2 inline-block text-xs text-primary underline underline-offset-4"
            >
              Ver registro público de esta bóveda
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
            <dt className="eyebrow">Saldo actual</dt>
            <dd className="tabular mt-2 font-display text-2xl font-semibold">
              <span className="mr-1 text-base font-normal text-base-content/65">US$</span>
              {formatBaseUnitsToUsdc(vaultTokenBalanceBaseUnits)}
            </dd>
          </div>
          <div className="bg-base-100 p-4">
            <dt className="eyebrow">Total aportado</dt>
            <dd className="tabular mt-2 font-display text-2xl font-semibold">
              <span className="mr-1 text-base font-normal text-base-content/65">US$</span>
              {formatBaseUnitsToUsdc(vault.totalDeposited)}
            </dd>
          </div>
          <div className="bg-base-100 p-4">
            <dt className="eyebrow">Se activa con</dt>
            <dd className="tabular mt-2 font-display text-2xl font-semibold">
              {vault.thresholdMm} mm
              <span className="ml-1 text-sm font-normal text-base-content/65">
                en {vault.windowDays} días
              </span>
            </dd>
          </div>
          <div className="bg-base-100 p-4">
            <dt className="eyebrow">Última lluvia registrada</dt>
            <dd className="tabular mt-2 text-sm font-semibold">
              {vault.lastReadingAt > 0 ? (
                <>
                  {vault.lastReadingMm} mm
                  <span className="block text-xs font-normal text-base-content/65">
                    {formatUnixTimestamp(vault.lastReadingAt)}
                  </span>
                </>
              ) : (
                "Aún sin datos de lluvia"
              )}
            </dd>
          </div>
        </dl>

        {vault.status === "triggered" && (
          <div role="status" className="alert alert-soft alert-warning mt-4 alert-vertical items-start gap-2">
            <span className="font-semibold">
              Emergencia climática confirmada ({formatUnixTimestamp(vault.triggeredAt)})
            </span>
            <span className="text-sm text-base-content/75">
              Las familias registradas ya pueden entrar a{" "}
              <Link href="/beneficiario" className="font-semibold text-primary underline underline-offset-4">
                Mis apoyos
              </Link>{" "}
              para cobrar la parte que les corresponde.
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
              Solo la organización que creó esta bóveda puede registrar
              beneficiarios o cerrarla. Cualquier persona puede aportar fondos
              mientras esté activa.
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
              Cerrar y recuperar el dinero
            </h2>
            <p className="mt-2 text-sm text-base-content/70">
              {vault.status === "active"
                ? "Puedes cerrar la bóveda y recuperar el dinero restante mientras no se haya activado la emergencia."
                : "Todos los beneficiarios ya cobraron; puedes cerrar la bóveda."}
            </p>
          </div>

          <TxFeedbackBanner
            state={closeTx}
            loadingText="Cerrando la bóveda..."
          />

          {confirmClose ? (
            <div role="alert" className="alert alert-soft alert-error alert-vertical items-start gap-3">
              <span className="font-semibold">
                ¿Cerrar la bóveda {alias ?? `#${vault.vaultId.toString()}`}? Esta
                acción no se puede deshacer.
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
        <p className="eyebrow">Historial</p>
        <h2 className="mt-1 font-display text-2xl font-semibold">
          Actividad reciente
        </h2>
        {recentSignatures.length === 0 ? (
          <p className="mt-2 text-sm text-base-content/70">
            Todavía no hay movimientos.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-base-300 border-t border-base-300 text-sm">
            {recentSignatures.map((item) => (
              <li
                key={item.signature}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${item.failed ? "bg-error" : "bg-success"}`}
                  />
                  <span className="font-medium">
                    {item.failed ? "Operación no completada" : "Operación completada"}
                  </span>
                  <span className="tabular text-xs text-base-content/65">
                    ·{" "}
                    {item.blockTime
                      ? formatUnixTimestamp(item.blockTime)
                      : "Reciente"}
                  </span>
                </span>
                <a
                  href={getExplorerTxUrl(item.signature, solanaNetwork)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-xs text-primary underline underline-offset-4"
                >
                  Ver comprobante
                  <span aria-hidden="true"> ↗</span>
                  <span className="sr-only"> (se abre en una pestaña nueva)</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

"use client";

import { useCallback, useMemo } from "react";
import Link from "next/link";
import { useAsyncResource } from "@/hooks/useAsyncResource";
import {
  useBeneficiaryDirectory,
  type BeneficiaryProfileDTO,
} from "@/hooks/useBeneficiaryDirectory";
import { useVaultDetail } from "@/hooks/useVaultDetail";
import { getPublicConfig } from "@/lib/config/env";
import {
  getExplorerAddressUrl,
  getExplorerTxUrl,
} from "@/lib/config/constants";
import { formatBaseUnitsToUsdc } from "@/lib/solana/amounts";
import { shortenAddress } from "@/lib/solana/signer";
import { VaultStatusBadge } from "@/components/ui/StatusBadge";
import { TxFeedbackBanner } from "@/components/ui/TxFeedbackBanner";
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

export function VaultDetailView({ vaultAddress }: { vaultAddress: string }) {
  const {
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
  } = useVaultDetail(vaultAddress);

  const { solanaNetwork } = getPublicConfig();
  const { lookupWallets } = useBeneficiaryDirectory();

  const beneficiaryWallets = useMemo(
    () => beneficiaries.map((b) => b.wallet.toBase58()),
    [beneficiaries],
  );

  const fetchProfiles = useCallback(
    () => lookupWallets(beneficiaryWallets),
    [beneficiaryWallets, lookupWallets],
  );

  const { data: directoryProfiles } = useAsyncResource<
    BeneficiaryProfileDTO[]
  >([], beneficiaryWallets.length > 0, fetchProfiles, "");

  const profilesByWallet = useMemo(
    () =>
      new Map(directoryProfiles.map((profile) => [profile.walletAddress, profile])),
    [directoryProfiles],
  );

  if (loading) {
    return (
      <div className="flex min-h-40 items-center justify-center rounded-xl border border-base-300 bg-base-100 p-6">
        <span
          className="loading loading-spinner loading-md text-primary"
          aria-hidden="true"
        />
        <span className="ml-3 text-sm text-slate-700">
          Consultando bóveda en Solana Devnet...
        </span>
      </div>
    );
  }

  if (error || !vault) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-error bg-base-100 p-6 text-sm"
      >
        <p className="font-semibold text-error">
          {error ?? "No se encontró la bóveda solicitada."}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void refresh()}
            className="btn btn-outline min-h-11 border-base-300 text-base-content"
          >
            Reintentar
          </button>
          <Link
            href="/dashboard"
            className="btn btn-primary min-h-11 px-5 text-sm font-semibold"
          >
            Volver al panel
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
      <section className="rounded-xl border border-base-300 bg-base-100 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-slate-600">
              Bóveda #{vault.vaultId.toString()} · Región {vault.regionId}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-base-content">
              Detalle de bóveda
            </h1>
            <a
              href={getExplorerAddressUrl(
                vault.address.toBase58(),
                solanaNetwork,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex min-h-11 items-center font-mono text-xs text-primary underline underline-offset-4"
            >
              PDA: {shortenAddress(vault.address.toBase58(), 8)}
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <VaultStatusBadge status={vault.status} />
            <button
              type="button"
              onClick={() => void refresh()}
              className="btn btn-outline min-h-11 border-base-300 px-4 text-xs text-base-content"
            >
              Actualizar
            </button>
          </div>
        </div>

        <dl className="mt-5 grid gap-4 border-t border-base-300 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">
              Saldo real on-chain
            </dt>
            <dd className="mt-1 font-mono text-xl font-bold text-base-content">
              {formatBaseUnitsToUsdc(vaultTokenBalanceBaseUnits)} USDC
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">
              Total depositado histórico
            </dt>
            <dd className="mt-1 font-mono text-base font-semibold text-base-content">
              {formatBaseUnitsToUsdc(vault.totalDeposited)} USDC
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">
              Umbral y ventana
            </dt>
            <dd className="mt-1 text-base font-medium text-base-content">
              {vault.thresholdMm} mm en {vault.windowDays} días
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">
              Último reporte climático
            </dt>
            <dd className="mt-1 text-sm text-base-content">
              {vault.lastReadingAt > 0 ? (
                <>
                  <strong>{vault.lastReadingMm} mm</strong>
                  <span className="block text-xs text-slate-600">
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
          <div
            role="status"
            className="mt-4 rounded-lg border border-warning bg-amber-50 p-4 text-sm text-base-content"
          >
            <p className="font-semibold text-warning">
              Evento climático activado ({formatUnixTimestamp(vault.triggeredAt)})
            </p>
            <p className="mt-1 text-slate-700">
              Los beneficiarios registrados ya pueden ingresar a{" "}
              <Link href="/claim" className="font-semibold text-primary underline">
                Cobrar fondos
              </Link>{" "}
              para retirar su participación en USDC.
            </p>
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
          <section className="rounded-xl border border-base-300 bg-base-100 p-5 text-sm">
            <h2 className="text-lg font-semibold text-base-content">
              Registro de beneficiarios
            </h2>
            <p className="mt-2 text-slate-700">
              Solo la cuenta creadora (
              <code className="font-mono text-xs">
                {shortenAddress(vault.authority.toBase58(), 6)}
              </code>
              ) puede registrar nuevos beneficiarios o cerrar la bóveda.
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
        <section className="space-y-3 rounded-xl border border-base-300 bg-base-100 p-5">
          <h2 className="text-lg font-semibold text-base-content">
            Cerrar y recuperar saldo
          </h2>
          <p className="text-sm text-slate-700">
            {vault.status === "active"
              ? "Mientras la bóveda siga Activa, puedes cerrarla y recuperar el saldo USDC restante."
              : "Todos los beneficiarios ya cobraron; puedes cerrar la cuenta de la bóveda."}
          </p>
          <TxFeedbackBanner
            state={closeTx}
            loadingText="Cerrando bóveda en Solana Devnet..."
          />
          <button
            type="button"
            disabled={closeTx.status === "loading"}
            onClick={() => void submitCloseVault()}
            className="btn btn-outline min-h-11 border-error px-5 text-sm font-semibold text-error hover:bg-red-50"
          >
            {closeTx.status === "loading"
              ? "Cerrando bóveda..."
              : "Cerrar bóveda"}
          </button>
        </section>
      )}

      <section className="rounded-xl border border-base-300 bg-base-100 p-5">
        <h2 className="text-lg font-semibold text-base-content">
          Actividad reciente en Solana Devnet
        </h2>
        {recentSignatures.length === 0 ? (
          <p className="mt-2 text-sm text-slate-700">
            Sin transacciones registradas aún.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-base-300 border-t border-base-300 text-sm">
            {recentSignatures.map((item) => (
              <li
                key={item.signature}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <a
                  href={getExplorerTxUrl(item.signature, solanaNetwork)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center font-mono text-xs text-primary underline underline-offset-4"
                >
                  {shortenAddress(item.signature, 10)}
                </a>
                <span className="text-xs text-slate-600">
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

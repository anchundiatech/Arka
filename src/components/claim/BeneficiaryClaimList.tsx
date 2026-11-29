"use client";

import { useState } from "react";
import {
  formatBaseUnitsToUsdc,
  formatBpsAsPercent,
} from "@/lib/solana/amounts";
import { shortenAddress } from "@/lib/solana/signer";
import { readVaultAlias } from "@/lib/solana/vault-aliases";
import { TxFeedbackBanner } from "@/components/ui/TxFeedbackBanner";
import type { AvailableWalletOption } from "@/hooks/useDevnetSigner";
import type { BeneficiaryClaimItem, UseClaimResult } from "@/hooks/useClaim";
import { useArkaAuth } from "@/hooks/useArkaAuth";

export interface BeneficiaryClaimListProps {
  configured: boolean;
  isAuthenticated?: boolean;
  walletAddress: string | null;
  walletName: string | null;
  availableWallets: AvailableWalletOption[];
  connecting: boolean;
  connectWallet: (name: AvailableWalletOption["name"]) => Promise<void>;
  disconnectWallet: () => Promise<void>;
  claim: UseClaimResult;
}

type PayoutStatus = BeneficiaryClaimItem["payoutStatus"];

const STEPS: readonly PayoutStatus[] = ["pendiente", "en_camino", "recibido"];

const STATUS_UI: Record<PayoutStatus, { label: string; step: string; badge: string; dot: string }> = {
  pendiente: { label: "En resguardo", step: "Fondo listo", badge: "badge-ghost", dot: "bg-base-content/40" },
  en_camino: { label: "Emergencia confirmada", step: "Emergencia", badge: "badge-soft badge-warning", dot: "bg-warning" },
  recibido: { label: "Recibido", step: "Recibido", badge: "badge-soft badge-success", dot: "bg-success" },
};

function Spinner({ small = false }: { small?: boolean }) {
  return (
    <span
      className={`loading loading-spinner ${small ? "loading-sm" : "loading-md"} text-primary`}
      aria-hidden="true"
    />
  );
}

function sumShares(items: BeneficiaryClaimItem[], status: PayoutStatus): bigint {
  return items
    .filter((entry) => entry.payoutStatus === status)
    .reduce((sum, entry) => sum + entry.estimatedShareBaseUnits, BigInt(0));
}

export function BeneficiaryClaimList({
  configured,
  isAuthenticated = false,
  walletAddress,
  walletName,
  availableWallets,
  connecting,
  connectWallet,
  disconnectWallet,
  claim,
}: BeneficiaryClaimListProps) {
  const { email } = useArkaAuth();
  const [showWalletOption, setShowWalletOption] = useState(false);
  const {
    connected,
    canSign,
    usingEmbeddedWallet,
    embeddedWalletBalanceBaseUnits,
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

  const advancedWallet = (
    <AdvancedWalletOption
      open={showWalletOption}
      onOpen={() => setShowWalletOption(true)}
      availableWallets={availableWallets}
      connecting={connecting}
      connectWallet={connectWallet}
    />
  );

  // Con correo pero todavía sin cuenta: Pollar está creando la cuenta interna.
  if (!connected) {
    return (
      <div className="space-y-4">
        <div
          role="status"
          aria-live="polite"
          className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-box border border-base-300 bg-base-100 p-6 text-center"
        >
          <Spinner />
          <p className="text-sm font-medium">
            {isAuthenticated ? "Preparando tu cuenta..." : "Conecta tu cuenta para ver tus apoyos"}
          </p>
          {isAuthenticated && (
            <p className="max-w-sm text-xs text-base-content/65">
              Solo pasa la primera vez y toma unos segundos.
            </p>
          )}
        </div>
        {advancedWallet}
      </div>
    );
  }

  const totalReceived = sumShares(items, "recibido");
  const totalOnTheWay = sumShares(items, "en_camino");
  const balance = usingEmbeddedWallet ? embeddedWalletBalanceBaseUnits : totalReceived;

  return (
    <div className="space-y-5">
      <section className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Tu dinero</p>
            <p className="tabular mt-2 font-display text-4xl font-semibold">
              <span className="mr-1 text-xl font-normal text-base-content/60">US$</span>
              {balance !== null ? formatBaseUnitsToUsdc(balance) : "—"}
            </p>
            <p className="mt-1 text-sm text-base-content/70">
              {usingEmbeddedWallet
                ? `Disponible en tu cuenta${email ? ` · ${email}` : ""}`
                : `Recibido en tu billetera ${walletName ?? "digital"}${
                    walletAddress ? ` · ${shortenAddress(walletAddress, 4)}` : ""
                  }`}
            </p>
            {totalOnTheWay > BigInt(0) && (
              <p className="mt-3 inline-flex items-center gap-2 rounded-field bg-warning/10 px-3 py-1.5 text-sm font-medium">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-warning" />
                US$ {formatBaseUnitsToUsdc(totalOnTheWay)} en camino
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={loading}
              className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
            >
              {loading ? "Actualizando..." : "Actualizar"}
            </button>
            {canSign && !usingEmbeddedWallet && (
              <button
                type="button"
                onClick={() => void disconnectWallet()}
                className="btn btn-ghost min-h-11 px-3 text-sm"
              >
                Desconectar billetera
              </button>
            )}
          </div>
        </div>
      </section>

      <TxFeedbackBanner
        state={claimTx}
        loadingText="Procesando tu retiro... esto suele tardar unos segundos."
      />

      {error && (
        <div role="alert" className="alert alert-soft alert-error">
          <span>{error}</span>
        </div>
      )}

      <section aria-labelledby="apoyos-heading" className="space-y-3">
        <h2 id="apoyos-heading" className="font-display text-2xl font-semibold">
          Tus apoyos
        </h2>

        {loading && items.length === 0 ? (
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-32 items-center justify-center gap-3 rounded-box border border-base-300 bg-base-100 p-6"
          >
            <Spinner />
            <span className="text-sm text-base-content/70">Buscando tus apoyos...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-box border border-dashed border-base-300 bg-base-100 p-6 text-center text-sm text-base-content/70">
            <p className="font-semibold text-base-content">Aún no tienes apoyos asignados</p>
            <p className="mx-auto mt-1 max-w-md">
              Cuando una organización te registre como beneficiario, aparecerá
              aquí. Si crees que es un error, confirma con tu organización que
              usó este mismo correo{email ? ` (${email})` : ""}.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((entry) => (
              <ApoyoCard
                key={entry.beneficiary.address.toBase58()}
                entry={entry}
                usingEmbeddedWallet={usingEmbeddedWallet}
                claimBusy={claimTx.status === "loading"}
                isClaimingThis={
                  claimTx.status === "loading" &&
                  claimingVaultAddress === entry.vault.address.toBase58()
                }
                onClaim={() => void executeClaim(entry.vault)}
              />
            ))}
          </ul>
        )}
      </section>

      {!canSign && advancedWallet}
    </div>
  );
}

function ApoyoCard({
  entry,
  usingEmbeddedWallet,
  claimBusy,
  isClaimingThis,
  onClaim,
}: {
  entry: BeneficiaryClaimItem;
  usingEmbeddedWallet: boolean;
  claimBusy: boolean;
  isClaimingThis: boolean;
  onClaim: () => void;
}) {
  const alias = readVaultAlias(entry.vault.address.toBase58());
  const status = STATUS_UI[entry.payoutStatus];
  const amount = formatBaseUnitsToUsdc(entry.estimatedShareBaseUnits);
  const currentStep = STEPS.indexOf(entry.payoutStatus);

  return (
    <li className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">
            {alias ?? `Fondo #${entry.vault.vaultId.toString()}`} · Zona {entry.vault.regionId}
          </p>
          <p className="tabular mt-2 font-display text-3xl font-semibold">
            <span className="mr-1 text-lg font-normal text-base-content/60">US$</span>
            {amount}
          </p>
          <p className="tabular mt-1 text-xs text-base-content/65">
            Tu parte: {formatBpsAsPercent(entry.beneficiary.shareBps)} del fondo
          </p>
        </div>
        <span className={`badge badge-sm gap-1.5 ${status.badge}`}>
          <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
          {status.label}
        </span>
      </div>

      <ol className="mt-5 grid grid-cols-3 gap-2 text-[11px] text-base-content/60" aria-label="Estado del apoyo">
        {STEPS.map((step, index) => (
          <li key={step} aria-current={index === currentStep ? "step" : undefined}>
            <span
              className={`block h-1.5 rounded-full ${index <= currentStep ? "bg-primary" : "bg-base-300"}`}
            />
            <span className={`mt-1.5 block ${index === currentStep ? "font-semibold text-base-content" : ""}`}>
              {STATUS_UI[step].step}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-5">
        {entry.payoutStatus === "recibido" ? (
          <div className="alert alert-soft alert-success">
            <span>
              ✓ Recibiste US$ {amount}.{" "}
              {usingEmbeddedWallet ? "Ya está en tu cuenta." : "Ya está en tu billetera."}
            </span>
          </div>
        ) : entry.payoutStatus === "pendiente" ? (
          <p className="rounded-field bg-base-200 p-3 text-sm text-base-content/75">
            Tu apoyo está reservado. Si se confirma una emergencia climática en
            tu zona, lo recibirás{usingEmbeddedWallet ? " automáticamente en tu cuenta" : ""}.
          </p>
        ) : entry.claimWindow.status === "closed" ? (
          <div className="alert alert-soft alert-warning">
            <span>
              El plazo para retirar este apoyo ya terminó. Si tienes dudas,
              contacta a tu organización.
            </span>
          </div>
        ) : entry.canClaim ? (
          <button
            type="button"
            disabled={claimBusy}
            onClick={onClaim}
            className="btn btn-primary min-h-12 w-full text-sm font-semibold"
          >
            {isClaimingThis ? (
              <>
                <Spinner small />
                Retirando tu apoyo...
              </>
            ) : (
              `Retirar US$ ${amount}`
            )}
          </button>
        ) : (
          <div role="status" className="rounded-field border border-warning/30 bg-warning/10 p-3 text-sm">
            <p className="font-semibold">Tu apoyo está en camino</p>
            <p className="mt-0.5 text-base-content/75">
              {usingEmbeddedWallet
                ? "Se confirmó la emergencia. Tu organización enviará el dinero a tu cuenta; no tienes que hacer nada."
                : "Se confirmó la emergencia, pero todavía no se puede retirar: el fondo aún no tiene saldo suficiente o el plazo no está abierto."}
            </p>
            {entry.claimWindow.closesAt && (
              <p className="tabular mt-1 text-xs text-base-content/65">
                Disponible hasta el{" "}
                {new Date(entry.claimWindow.closesAt * 1000).toLocaleString("es-EC", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

function AdvancedWalletOption({
  open,
  onOpen,
  availableWallets,
  connecting,
  connectWallet,
}: {
  open: boolean;
  onOpen: () => void;
  availableWallets: AvailableWalletOption[];
  connecting: boolean;
  connectWallet: (name: AvailableWalletOption["name"]) => Promise<void>;
}) {
  if (!open) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="text-xs font-semibold text-base-content/60 underline underline-offset-4"
      >
        ¿Te registraron con una billetera digital propia? Conéctala aquí
      </button>
    );
  }
  return (
    <section className="rounded-box border border-base-300 bg-base-100 p-5 text-sm">
      <p className="font-semibold">Conectar mi billetera digital</p>
      <p className="mt-1 text-xs text-base-content/65">
        Solo si tu organización te registró con una billetera como Phantom o
        Solflare. Si te registró con tu correo, no necesitas esto.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {availableWallets.length === 0 ? (
          <p className="text-xs text-base-content/70">
            No encontramos una billetera en este navegador.
          </p>
        ) : (
          availableWallets.map((item) => (
            <button
              key={item.name}
              type="button"
              disabled={connecting}
              onClick={() => void connectWallet(item.name)}
              className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
            >
              {connecting ? "Conectando..." : `Conectar ${item.name}`}
            </button>
          ))
        )}
      </div>
    </section>
  );
}

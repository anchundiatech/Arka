"use client";

import type { TxActionState } from "@/hooks/useTxAction";

export function TxFeedbackBanner({
  state,
  loadingText = "Esperando firma y confirmación en Solana Devnet...",
}: {
  state: TxActionState;
  loadingText?: string;
}) {
  if (state.status === "idle") {
    return null;
  }

  if (state.status === "loading") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="alert alert-soft alert-info"
      >
        <span
          className="loading loading-spinner loading-sm text-info"
          aria-hidden="true"
        />
        <span>{loadingText}</span>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div role="alert" className="alert alert-soft alert-error">
        <span>{state.errorMessage ?? "No se pudo completar la operación."}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="alert alert-soft alert-success alert-vertical items-start gap-1"
    >
      <span className="font-semibold">
        {state.successMessage ?? "Operación confirmada en Solana Devnet."}
      </span>
      {state.signature && (
        <span className="tabular break-all font-mono text-xs text-base-content/70">
          Firma: {state.signature}
        </span>
      )}
      {state.explorerUrl && (
        <a
          href={state.explorerUrl}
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
  );
}

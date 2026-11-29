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
        className="flex items-center gap-3 rounded-lg border border-base-300 bg-base-200 p-3 text-sm text-base-content"
      >
        <span
          className="loading loading-spinner loading-sm text-primary"
          aria-hidden="true"
        />
        <span>{loadingText}</span>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div
        role="alert"
        className="rounded-lg border border-error bg-red-50 p-3 text-sm text-error"
      >
        {state.errorMessage ?? "No se pudo completar la operación."}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-lg border border-success bg-green-50 p-4 text-sm text-base-content"
    >
      <p className="font-semibold text-success">
        {state.successMessage ?? "Operación confirmada en Solana Devnet."}
      </p>
      {state.signature && (
        <p className="mt-1 break-all font-mono text-xs text-slate-700">
          Firma: {state.signature}
        </p>
      )}
      {state.explorerUrl && (
        <a
          href={state.explorerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
        >
          Ver transacción en Solana Explorer
        </a>
      )}
    </div>
  );
}

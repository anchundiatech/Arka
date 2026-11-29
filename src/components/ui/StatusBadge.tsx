"use client";

import type { VaultStatusKind } from "@/lib/solana/idl";

export function VaultStatusBadge({ status }: { status: VaultStatusKind }) {
  if (status === "triggered") {
    return (
      <span className="badge min-h-7 bg-warning px-3 text-xs font-semibold text-warning-content">
        Activada (lista para cobro)
      </span>
    );
  }
  return (
    <span className="badge min-h-7 bg-primary px-3 text-xs font-semibold text-primary-content">
      Activa
    </span>
  );
}

export function ClaimStatusBadge({
  vaultStatus,
  claimed,
}: {
  vaultStatus: VaultStatusKind;
  claimed: boolean;
}) {
  if (claimed) {
    return (
      <span className="badge min-h-7 bg-success px-3 text-xs font-semibold text-success-content">
        Cobrado
      </span>
    );
  }
  if (vaultStatus === "triggered") {
    return (
      <span className="badge min-h-7 bg-warning px-3 text-xs font-semibold text-warning-content">
        Disponible para cobro
      </span>
    );
  }
  return (
    <span className="badge min-h-7 border border-base-300 bg-base-200 px-3 text-xs font-medium text-slate-800">
      En resguardo
    </span>
  );
}

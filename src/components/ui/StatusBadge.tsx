import type { VaultStatusKind } from "@/lib/solana/idl";

export function VaultStatusBadge({ status }: { status: VaultStatusKind }) {
  if (status === "triggered") {
    return (
      <span className="badge badge-sm badge-soft badge-warning gap-1.5">
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-warning" />
        Activada · lista para cobro
      </span>
    );
  }
  return (
    <span className="badge badge-sm badge-soft badge-success gap-1.5">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />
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
      <span className="badge badge-sm badge-soft badge-success">
        Cobrado
      </span>
    );
  }
  if (vaultStatus === "triggered") {
    return (
      <span className="badge badge-sm badge-soft badge-warning">
        Disponible para cobro
      </span>
    );
  }
  return <span className="badge badge-sm badge-ghost">En resguardo</span>;
}

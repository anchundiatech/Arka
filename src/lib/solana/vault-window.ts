import type { ArkaVaultAccount } from "@/lib/solana/idl";

const SECONDS_PER_DAY = 86_400;

export type ClaimWindowStatus = "pending" | "open" | "closed";

export interface ClaimWindowInfo {
  status: ClaimWindowStatus;
  opensAt: number | null;
  closesAt: number | null;
  remainingSeconds: number;
  label: string;
}

function formatDuration(totalSeconds: number): string {
  const days = Math.floor(totalSeconds / SECONDS_PER_DAY);
  const hours = Math.floor((totalSeconds % SECONDS_PER_DAY) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

export function getClaimWindow(
  vault: Pick<ArkaVaultAccount, "status" | "triggeredAt" | "windowDays">,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): ClaimWindowInfo {
  if (vault.status !== "triggered" || vault.triggeredAt <= 0) {
    return {
      status: "pending",
      opensAt: null,
      closesAt: null,
      remainingSeconds: 0,
      label: "A la espera del disparador climático",
    };
  }

  const closesAt = vault.triggeredAt + vault.windowDays * SECONDS_PER_DAY;
  const remainingSeconds = Math.max(0, closesAt - Math.floor(nowSeconds));

  if (remainingSeconds === 0) {
    return {
      status: "closed",
      opensAt: vault.triggeredAt,
      closesAt,
      remainingSeconds: 0,
      label: "La ventana de cobro ya cerró",
    };
  }

  return {
    status: "open",
    opensAt: vault.triggeredAt,
    closesAt,
    remainingSeconds,
    label: `Ventana de seguridad abierta · cierra en ${formatDuration(remainingSeconds)}`,
  };
}

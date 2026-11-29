"use client";

import Link from "next/link";
import type { VaultWithLiveBalance } from "@/hooks/useVaults";
import { formatBaseUnitsToUsdc, formatBpsAsPercent } from "@/lib/solana/amounts";
import { shortenAddress } from "@/lib/solana/signer";
import { VaultStatusBadge } from "@/components/ui/StatusBadge";

export function VaultCard({ item }: { item: VaultWithLiveBalance }) {
  const { vault, tokenBalanceBaseUnits } = item;
  const vaultAddr = vault.address.toBase58();

  return (
    <article className="flex flex-col justify-between rounded-xl border border-base-300 bg-base-100 p-5">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-mono text-xs text-slate-600">
              Bóveda #{vault.vaultId.toString()}
            </p>
            <h3 className="mt-0.5 text-lg font-semibold text-base-content">
              Región {vault.regionId}
            </h3>
          </div>
          <VaultStatusBadge status={vault.status} />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-base-300 pt-4 text-sm">
          <div>
            <dt className="text-xs text-slate-600">Saldo actual</dt>
            <dd className="mt-0.5 font-mono text-base font-bold text-base-content">
              {formatBaseUnitsToUsdc(tokenBalanceBaseUnits)} USDC
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-600">Umbral / Ventana</dt>
            <dd className="mt-0.5 font-medium text-base-content">
              {vault.thresholdMm} mm · {vault.windowDays} días
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-600">Beneficiarios</dt>
            <dd className="mt-0.5 text-base-content">
              {vault.beneficiaryCount} ({formatBpsAsPercent(vault.totalSharesBps)}{" "}
              asignado)
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-600">Último reporte</dt>
            <dd className="mt-0.5 text-base-content">
              {vault.lastReadingAt > 0
                ? `${vault.lastReadingMm} mm`
                : "Sin lecturas"}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-base-300 pt-4">
        <span className="font-mono text-xs text-slate-600">
          {shortenAddress(vaultAddr, 5)}
        </span>
        <Link
          href={`/dashboard/vault/${vaultAddr}`}
          className="btn btn-primary min-h-11 px-4 text-sm font-semibold"
        >
          Administrar
        </Link>
      </div>
    </article>
  );
}

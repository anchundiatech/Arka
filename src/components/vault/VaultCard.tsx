import Link from "next/link";
import type { VaultWithLiveBalance } from "@/hooks/useVaults";
import { formatBaseUnitsToUsdc, formatBpsAsPercent } from "@/lib/solana/amounts";
import { shortenAddress } from "@/lib/solana/signer";
import { VaultStatusBadge } from "@/components/ui/StatusBadge";

export function VaultCard({ item }: { item: VaultWithLiveBalance }) {
  const { vault, tokenBalanceBaseUnits } = item;
  const vaultAddr = vault.address.toBase58();

  return (
    <article className="card card-border border-base-300 bg-base-100">
      <div className="card-body gap-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Bóveda #{vault.vaultId.toString()}</p>
            <h3 className="mt-1 font-display text-2xl font-semibold">
              Región {vault.regionId}
            </h3>
          </div>
          <VaultStatusBadge status={vault.status} />
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-base-300 pt-4 text-sm">
          <div>
            <dt className="text-xs text-base-content/60">Saldo actual</dt>
            <dd className="tabular mt-1 font-mono font-semibold">
              {formatBaseUnitsToUsdc(tokenBalanceBaseUnits)} USDC
            </dd>
          </div>
          <div>
            <dt className="text-xs text-base-content/60">Umbral / Ventana</dt>
            <dd className="tabular mt-1 font-medium">
              {vault.thresholdMm} mm · {vault.windowDays} días
            </dd>
          </div>
          <div>
            <dt className="text-xs text-base-content/60">Beneficiarios</dt>
            <dd className="tabular mt-1">
              {vault.beneficiaryCount} ({formatBpsAsPercent(vault.totalSharesBps)})
            </dd>
          </div>
          <div>
            <dt className="text-xs text-base-content/60">Último reporte</dt>
            <dd className="tabular mt-1">
              {vault.lastReadingAt > 0
                ? `${vault.lastReadingMm} mm`
                : "Sin lecturas"}
            </dd>
          </div>
        </dl>

        <div className="card-actions mt-1 flex-wrap items-center justify-between gap-3 border-t border-base-300 pt-4">
          <span className="font-mono text-xs text-base-content/60">
            {shortenAddress(vaultAddr, 5)}
          </span>
          <Link
            href={`/dashboard/vault/${vaultAddr}`}
            aria-label={`Administrar bóveda ${vault.vaultId.toString()} de la región ${vault.regionId}`}
            className="btn btn-primary min-h-11 px-4 text-sm font-semibold"
          >
            Administrar
          </Link>
        </div>
      </div>
    </article>
  );
}

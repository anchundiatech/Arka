import type { BeneficiaryProfileDTO } from "@/hooks/useBeneficiaryDirectory";
import type {
  ArkaBeneficiaryAccount,
  ArkaVaultAccount,
} from "@/lib/solana/idl";
import { getPublicConfig } from "@/lib/config/env";
import { getExplorerAddressUrl } from "@/lib/config/constants";
import {
  calculateShareAmountBaseUnits,
  formatBaseUnitsToUsdc,
  formatBpsAsPercent,
  MAX_TOTAL_SHARES_BPS,
} from "@/lib/solana/amounts";
import { shortenAddress } from "@/lib/solana/signer";
import { ClaimStatusBadge } from "@/components/ui/StatusBadge";

export function BeneficiaryList({
  vault,
  vaultTokenBalanceBaseUnits,
  beneficiaries,
  profilesByWallet,
}: {
  vault: ArkaVaultAccount;
  vaultTokenBalanceBaseUnits: bigint;
  beneficiaries: ArkaBeneficiaryAccount[];
  profilesByWallet?: ReadonlyMap<string, BeneficiaryProfileDTO>;
}) {
  const { solanaNetwork } = getPublicConfig();
  const poolBaseUnits =
    vault.payoutPool > BigInt(0) ? vault.payoutPool : vaultTokenBalanceBaseUnits;
  const remainingBps = Math.max(0, MAX_TOTAL_SHARES_BPS - vault.totalSharesBps);

  return (
    <section
      aria-labelledby="beneficiaries-heading"
      className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Distribución</p>
          <h2
            id="beneficiaries-heading"
            className="mt-1 font-display text-2xl font-semibold"
          >
            Beneficiarios registrados
          </h2>
          <p className="mt-2 text-sm text-base-content/70">
            Asignado:{" "}
            <strong className="font-semibold">
              {formatBpsAsPercent(vault.totalSharesBps)}
            </strong>{" "}
            · Disponible: {formatBpsAsPercent(remainingBps)}
          </p>
        </div>

        <span className="tabular font-mono text-xs text-base-content/70">
          Ya cobraron: {vault.claimedCount} de {vault.beneficiaryCount}
        </span>
      </div>

      <progress
        aria-label="Porcentaje total asignado a beneficiarios"
        className="progress progress-primary mt-4 h-2.5 w-full bg-base-300"
        value={vault.totalSharesBps}
        max={MAX_TOTAL_SHARES_BPS}
      />

      {beneficiaries.length === 0 ? (
        <div className="alert alert-soft alert-info mt-4">
          <span>Aún no hay beneficiarios registrados en esta bóveda.</span>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-base-300 border-t border-base-300">
          {beneficiaries.map((beneficiary) => {
            const walletAddr = beneficiary.wallet.toBase58();
            const profile = profilesByWallet?.get(walletAddr);
            const shareAmount = calculateShareAmountBaseUnits(
              poolBaseUnits,
              beneficiary.shareBps,
            );
            return (
              <li
                key={beneficiary.address.toBase58()}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div>
                  <p className="text-sm font-semibold">
                    {profile
                      ? (profile.fullName ?? profile.email)
                      : "Beneficiario sin correo vinculado"}
                  </p>
                  {profile?.fullName && (
                    <p className="text-xs text-base-content/70">{profile.email}</p>
                  )}
                  <a
                    href={getExplorerAddressUrl(walletAddr, solanaNetwork)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={walletAddr}
                    className="inline-block text-xs text-primary underline underline-offset-4"
                  >
                    {profile ? "Ver registro público" : `Cuenta ${shortenAddress(walletAddr, 4)}`}
                    <span aria-hidden="true"> ↗</span>
                    <span className="sr-only"> (se abre en una pestaña nueva)</span>
                  </a>
                  <p className="tabular text-xs text-base-content/70">
                    Recibe {formatBpsAsPercent(beneficiary.shareBps)} · aprox. US${" "}
                    {formatBaseUnitsToUsdc(shareAmount)}
                  </p>
                </div>

                <ClaimStatusBadge
                  vaultStatus={vault.status}
                  claimed={beneficiary.claimed}
                />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

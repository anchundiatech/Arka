"use client";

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
      className="rounded-xl border border-base-300 bg-base-100 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="beneficiaries-heading"
            className="text-lg font-semibold text-base-content"
          >
            Beneficiarios registrados
          </h2>
          <p className="mt-0.5 text-sm text-slate-700">
            Asignado:{" "}
            <strong className="font-semibold text-base-content">
              {formatBpsAsPercent(vault.totalSharesBps)}
            </strong>{" "}
            · Disponible por asignar: {formatBpsAsPercent(remainingBps)}
          </p>
        </div>

        <span className="font-mono text-xs text-slate-700">
          Cobrados: {vault.claimedCount}/{vault.beneficiaryCount}
        </span>
      </div>

      <progress
        aria-label="Porcentaje total asignado a beneficiarios"
        className="progress progress-primary mt-3 h-2.5 w-full bg-base-300"
        value={vault.totalSharesBps}
        max={MAX_TOTAL_SHARES_BPS}
      />

      {beneficiaries.length === 0 ? (
        <p className="mt-4 rounded-lg border border-base-300 bg-base-200 p-4 text-sm text-slate-700">
          Aún no hay beneficiarios registrados en esta bóveda.
        </p>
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
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  {profile && (
                    <p className="text-sm font-semibold text-base-content">
                      {profile.email}
                      {profile.fullName ? ` (${profile.fullName})` : ""}
                    </p>
                  )}
                  <a
                    href={getExplorerAddressUrl(walletAddr, solanaNetwork)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center font-mono text-xs sm:text-sm font-medium text-primary underline underline-offset-4"
                  >
                    {shortenAddress(walletAddr, 6)}
                  </a>
                  <p className="text-xs text-slate-700">
                    Participación: {formatBpsAsPercent(beneficiary.shareBps)} (
                    {formatBaseUnitsToUsdc(shareAmount)} USDC est.)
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

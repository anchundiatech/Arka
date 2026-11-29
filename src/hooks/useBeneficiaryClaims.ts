"use client";

import { useCallback, useMemo, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { getPublicConfig } from "@/lib/config/env";
import {
  createDevnetAnchorSigner,
  parseSolanaPublicKey,
  signSendAndConfirmTransaction,
} from "@/lib/solana/signer";
import {
  createClaimTransaction,
  fetchBeneficiariesByWallet,
  fetchTokenAccountBaseUnits,
  fetchVaultByAddress,
} from "@/lib/solana/program";
import type {
  ArkaBeneficiaryAccount,
  ArkaVaultAccount,
} from "@/lib/solana/idl";
import { calculateShareAmountBaseUnits } from "@/lib/solana/amounts";
import { useAsyncResource } from "./useAsyncResource";
import { useTxAction, type TxActionState } from "./useTxAction";

export interface BeneficiaryClaimItem {
  beneficiary: ArkaBeneficiaryAccount;
  vault: ArkaVaultAccount;
  vaultTokenBalanceBaseUnits: bigint;
  estimatedShareBaseUnits: bigint;
  canClaim: boolean;
}

export interface UseBeneficiaryClaimsResult {
  configured: boolean;
  connected: boolean;
  walletAddress: string | null;
  loading: boolean;
  error: string | null;
  items: BeneficiaryClaimItem[];
  claimingVaultAddress: string | null;
  claimTx: TxActionState;
  refresh: () => Promise<void>;
  executeClaim: (vault: ArkaVaultAccount) => Promise<boolean>;
}

const EMPTY_CLAIMS: BeneficiaryClaimItem[] = [];

/**
 * Descubre las bóvedas donde la wallet conectada figura como beneficiaria y ejecuta el cobro.
 */
export function useBeneficiaryClaims(): UseBeneficiaryClaimsResult {
  const { connection } = useConnection();
  const { publicKey, signTransaction, signAllTransactions } = useWallet();
  const publicConfig = useMemo(() => getPublicConfig(), []);

  const programPubkey = useMemo(
    () =>
      publicConfig.programId
        ? parseSolanaPublicKey(publicConfig.programId)
        : null,
    [publicConfig.programId],
  );

  const signer = useMemo(
    () =>
      createDevnetAnchorSigner({
        publicKey,
        signTransaction,
        signAllTransactions,
      }),
    [publicKey, signAllTransactions, signTransaction],
  );

  const claimTx = useTxAction();
  const [claimingVaultAddress, setClaimingVaultAddress] = useState<
    string | null
  >(null);

  const fetcher = useCallback(async (): Promise<BeneficiaryClaimItem[]> => {
    if (!programPubkey || !publicKey) {
      return EMPTY_CLAIMS;
    }

    const beneficiaryAccounts = await fetchBeneficiariesByWallet(
      connection,
      programPubkey,
      publicKey,
    );

    const resolved = await Promise.all(
      beneficiaryAccounts.map(async (beneficiary) => {
        const vault = await fetchVaultByAddress(
          connection,
          programPubkey,
          beneficiary.vault,
        );
        if (!vault) {
          return null;
        }
        const tokenBalance = await fetchTokenAccountBaseUnits(
          connection,
          vault.vaultToken,
        );
        const vaultTokenBalanceBaseUnits = tokenBalance ?? BigInt(0);
        const poolForEstimate =
          vault.payoutPool > BigInt(0)
            ? vault.payoutPool
            : vaultTokenBalanceBaseUnits;
        const estimatedShareBaseUnits = calculateShareAmountBaseUnits(
          poolForEstimate,
          beneficiary.shareBps,
        );
        const canClaim =
          vault.status === "triggered" &&
          !beneficiary.claimed &&
          estimatedShareBaseUnits > BigInt(0) &&
          vaultTokenBalanceBaseUnits > BigInt(0);

        return {
          beneficiary,
          vault,
          vaultTokenBalanceBaseUnits,
          estimatedShareBaseUnits,
          canClaim,
        };
      }),
    );

    return resolved
      .filter((entry): entry is BeneficiaryClaimItem => entry !== null)
      .sort((a, b) => Number(b.canClaim) - Number(a.canClaim));
  }, [connection, programPubkey, publicKey]);

  const { data: items, loading, error, refresh } = useAsyncResource(
    EMPTY_CLAIMS,
    Boolean(programPubkey && publicKey),
    fetcher,
    "No se pudieron consultar tus cobros pendientes en Devnet.",
  );

  const executeClaim = useCallback(
    async (vault: ArkaVaultAccount): Promise<boolean> => {
      if (!programPubkey) {
        claimTx.setError("Falta configurar NEXT_PUBLIC_PROGRAM_ID.");
        return false;
      }
      if (!signer) {
        claimTx.setError("Conecta tu wallet en Devnet para cobrar los fondos.");
        return false;
      }

      const targetAddr = vault.address.toBase58();
      setClaimingVaultAddress(targetAddr);

      try {
        const ok = await claimTx.execute(async () => {
          const { transaction } = await createClaimTransaction(connection, {
            programId: programPubkey,
            beneficiaryWallet: signer.publicKey,
            vault,
          });
          const { signature } = await signSendAndConfirmTransaction(
            connection,
            signer,
            transaction,
          );
          return {
            signature,
            successMessage:
              "Cobro confirmado. Los USDC fueron enviados a tu wallet.",
          };
        });

        if (ok) {
          await refresh();
        }
        return ok;
      } finally {
        setClaimingVaultAddress(null);
      }
    },
    [claimTx, connection, programPubkey, refresh, signer],
  );

  return {
    configured: Boolean(programPubkey),
    connected: Boolean(signer),
    walletAddress: publicKey?.toBase58() ?? null,
    loading,
    error,
    items,
    claimingVaultAddress,
    claimTx: claimTx.state,
    refresh,
    executeClaim,
  };
}

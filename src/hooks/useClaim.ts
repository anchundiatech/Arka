"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { getPublicConfig } from "@/lib/config/env";
import {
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
import { getClaimWindow, type ClaimWindowInfo } from "@/lib/solana/vault-window";
import { useArkaSigner } from "./useArkaSigner";
import { useAsyncResource } from "./useAsyncResource";
import { useTxAction, type TxActionState } from "./useTxAction";

export interface BeneficiaryClaimItem {
  beneficiary: ArkaBeneficiaryAccount;
  vault: ArkaVaultAccount;
  vaultTokenBalanceBaseUnits: bigint;
  estimatedShareBaseUnits: bigint;
  claimWindow: ClaimWindowInfo;
  canClaim: boolean;
}

export interface UseClaimResult {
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

interface ClaimSnapshot {
  beneficiary: ArkaBeneficiaryAccount;
  vault: ArkaVaultAccount;
  vaultTokenBalanceBaseUnits: bigint;
  estimatedShareBaseUnits: bigint;
}

const EMPTY_CLAIMS: ClaimSnapshot[] = [];

export function useClaim(): UseClaimResult {
  const { connection } = useConnection();
  const { signer, address } = useArkaSigner();
  const publicConfig = useMemo(() => getPublicConfig(), []);
  const [nowSeconds, setNowSeconds] = useState(() =>
    Math.floor(Date.now() / 1000),
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowSeconds(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const programPubkey = useMemo(
    () =>
      publicConfig.programId
        ? parseSolanaPublicKey(publicConfig.programId)
        : null,
    [publicConfig.programId],
  );

  const claimTx = useTxAction();
  const [claimingVaultAddress, setClaimingVaultAddress] = useState<
    string | null
  >(null);

  const fetcher = useCallback(async (): Promise<ClaimSnapshot[]> => {
    if (!programPubkey || !signer) {
      return EMPTY_CLAIMS;
    }

    const beneficiaryAccounts = await fetchBeneficiariesByWallet(
      connection,
      programPubkey,
      signer.publicKey,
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
        return {
          beneficiary,
          vault,
          vaultTokenBalanceBaseUnits,
          estimatedShareBaseUnits: calculateShareAmountBaseUnits(
            poolForEstimate,
            beneficiary.shareBps,
          ),
        };
      }),
    );

    return resolved.filter(
      (entry): entry is ClaimSnapshot => entry !== null,
    );
  }, [connection, programPubkey, signer]);

  const { data, loading, error, refresh } = useAsyncResource(
    EMPTY_CLAIMS,
    Boolean(programPubkey && signer),
    fetcher,
    "No se pudieron consultar tus cobros pendientes en Devnet.",
  );

  const items = useMemo<BeneficiaryClaimItem[]>(
    () =>
      data
        .map((item) => {
          const claimWindow = getClaimWindow(item.vault, nowSeconds);
          return {
            ...item,
            claimWindow,
            canClaim:
              !item.beneficiary.claimed &&
              claimWindow.status === "open" &&
              item.estimatedShareBaseUnits > BigInt(0) &&
              item.vaultTokenBalanceBaseUnits > BigInt(0),
          };
        })
        .sort((a, b) => Number(b.canClaim) - Number(a.canClaim)),
    [data, nowSeconds],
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
    walletAddress: address,
    loading,
    error,
    items,
    claimingVaultAddress,
    claimTx: claimTx.state,
    refresh,
    executeClaim,
  };
}

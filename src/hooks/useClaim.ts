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
  fetchWalletUsdcBaseUnits,
} from "@/lib/solana/program";
import type {
  ArkaBeneficiaryAccount,
  ArkaVaultAccount,
} from "@/lib/solana/idl";
import { calculateShareAmountBaseUnits } from "@/lib/solana/amounts";
import { getClaimWindow, type ClaimWindowInfo } from "@/lib/solana/vault-window";
import { useArkaAuth } from "./useArkaAuth";
import { useArkaSigner } from "./useArkaSigner";
import { useAsyncResource } from "./useAsyncResource";
import { useTxAction, type TxActionState } from "./useTxAction";

/**
 * "pendiente": la bóveda todavía no se activó por la condición climática.
 * "en_camino": se activó pero el beneficiario aún no cobró (con el contrato
 * actual, si solo tiene wallet embebida, no puede cobrar y queda así hasta
 * que exista el cobro automático de docs/contrato-cobro-automatico.md).
 * "recibido": el beneficiario ya cobró (`beneficiary.claimed`).
 */
export type PayoutStatus = "pendiente" | "en_camino" | "recibido";

export interface BeneficiaryClaimItem {
  beneficiary: ArkaBeneficiaryAccount;
  vault: ArkaVaultAccount;
  vaultTokenBalanceBaseUnits: bigint;
  estimatedShareBaseUnits: bigint;
  claimWindow: ClaimWindowInfo;
  payoutStatus: PayoutStatus;
  canClaim: boolean;
}

export interface UseClaimResult {
  configured: boolean;
  /** Hay una dirección (firmante o wallet embebida) con la que consultar apoyos. */
  connected: boolean;
  /** Puede realmente firmar y ejecutar un cobro (requiere wallet externa). */
  canSign: boolean;
  /**
   * true cuando la única dirección disponible es la wallet embebida de
   * Pollar: los apoyos se listan en solo lectura porque el contrato actual
   * no puede ejecutar `claim` sin la firma del beneficiario.
   */
  usingEmbeddedWallet: boolean;
  walletAddress: string | null;
  /** Saldo USDC de la wallet embebida ("Tu dinero"), o null si no aplica/no se sabe. */
  embeddedWalletBalanceBaseUnits: bigint | null;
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
  const { signer, address: signerAddress } = useArkaSigner();
  const { pollarEmbeddedAddress } = useArkaAuth();
  const publicConfig = useMemo(() => getPublicConfig(), []);
  const [nowSeconds, setNowSeconds] = useState(0);

  const canSign = Boolean(signer);
  const readAddress = signerAddress ?? pollarEmbeddedAddress ?? null;
  const usingEmbeddedWallet = !canSign && Boolean(pollarEmbeddedAddress);

  useEffect(() => {
    const sync = () => setNowSeconds(Math.floor(Date.now() / 1000));
    sync();
    const timer = window.setInterval(sync, 1000);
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

  const readPubkey = useMemo(
    () => (readAddress ? parseSolanaPublicKey(readAddress) : null),
    [readAddress],
  );

  const fetcher = useCallback(async (): Promise<ClaimSnapshot[]> => {
    if (!programPubkey || !readPubkey) {
      return EMPTY_CLAIMS;
    }

    const beneficiaryAccounts = await fetchBeneficiariesByWallet(
      connection,
      programPubkey,
      readPubkey,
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
  }, [connection, programPubkey, readPubkey]);

  const { data, loading, error, refresh } = useAsyncResource(
    EMPTY_CLAIMS,
    Boolean(programPubkey && readPubkey),
    fetcher,
    "No pudimos cargar tus apoyos. Inténtalo de nuevo.",
  );

  const usdcMintPubkey = useMemo(
    () => (publicConfig.usdcMint ? parseSolanaPublicKey(publicConfig.usdcMint) : null),
    [publicConfig.usdcMint],
  );

  const embeddedPubkey = useMemo(
    () =>
      pollarEmbeddedAddress ? parseSolanaPublicKey(pollarEmbeddedAddress) : null,
    [pollarEmbeddedAddress],
  );

  const fetchEmbeddedBalance = useCallback(async (): Promise<bigint | null> => {
    if (!embeddedPubkey || !usdcMintPubkey) {
      return null;
    }
    const result = await fetchWalletUsdcBaseUnits(
      connection,
      embeddedPubkey,
      usdcMintPubkey,
    );
    return result.balanceBaseUnits;
  }, [connection, embeddedPubkey, usdcMintPubkey]);

  const { data: embeddedWalletBalanceBaseUnits } = useAsyncResource<bigint | null>(
    null,
    Boolean(embeddedPubkey && usdcMintPubkey),
    fetchEmbeddedBalance,
    "No se pudo consultar el saldo de tu cuenta.",
  );

  const items = useMemo<BeneficiaryClaimItem[]>(
    () =>
      data
        .map((item) => {
          const claimWindow =
            nowSeconds === 0
              ? {
                  status: "pending" as const,
                  opensAt: null,
                  closesAt: null,
                  remainingSeconds: 0,
                  label: "Revisando el plazo de cobro...",
                }
              : getClaimWindow(item.vault, nowSeconds);
          const payoutStatus: PayoutStatus = item.beneficiary.claimed
            ? "recibido"
            : item.vault.status === "triggered"
              ? "en_camino"
              : "pendiente";
          return {
            ...item,
            claimWindow,
            payoutStatus,
            canClaim:
              canSign &&
              !item.beneficiary.claimed &&
              claimWindow.status === "open" &&
              item.estimatedShareBaseUnits > BigInt(0) &&
              item.vaultTokenBalanceBaseUnits > BigInt(0),
          };
        })
        .sort((a, b) => Number(b.canClaim) - Number(a.canClaim)),
    [canSign, data, nowSeconds],
  );

  const executeClaim = useCallback(
    async (vault: ArkaVaultAccount): Promise<boolean> => {
      if (!programPubkey) {
        claimTx.setError("Falta configurar NEXT_PUBLIC_PROGRAM_ID.");
        return false;
      }
      if (!signer) {
        claimTx.setError(
          "Conecta tu billetera digital para confirmar esta operación.",
        );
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
              "¡Listo! Tu apoyo fue enviado a tu billetera.",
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
    connected: Boolean(readAddress),
    canSign,
    usingEmbeddedWallet,
    walletAddress: readAddress,
    embeddedWalletBalanceBaseUnits,
    loading,
    error,
    items,
    claimingVaultAddress,
    claimTx: claimTx.state,
    refresh,
    executeClaim,
  };
}

"use client";

import { useCallback, useMemo } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { getPublicConfig } from "@/lib/config/env";
import {
  createDevnetAnchorSigner,
  parseSolanaPublicKey,
  signSendAndConfirmTransaction,
} from "@/lib/solana/signer";
import {
  createAddBeneficiaryTransaction,
  createCloseVaultTransaction,
  createDepositTransaction,
  fetchBeneficiariesForVault,
  fetchTokenAccountBaseUnits,
  fetchVaultByAddress,
  fetchWalletUsdcBaseUnits,
} from "@/lib/solana/program";
import type {
  ArkaBeneficiaryAccount,
  ArkaVaultAccount,
} from "@/lib/solana/idl";
import {
  validateAddBeneficiaryInput,
  validateDepositInput,
} from "@/lib/solana/vault-validation";
import { useAsyncResource } from "./useAsyncResource";
import { useTxAction, type TxActionState } from "./useTxAction";

export interface VaultRecentSignature {
  signature: string;
  blockTime: number | null;
  failed: boolean;
}

interface VaultDetailSnapshot {
  vault: ArkaVaultAccount | null;
  vaultTokenBalanceBaseUnits: bigint;
  beneficiaries: ArkaBeneficiaryAccount[];
  recentSignatures: VaultRecentSignature[];
  userUsdcBalanceBaseUnits: bigint | null;
  hasUserUsdcAta: boolean;
  notFoundError: string | null;
}

const EMPTY_DETAIL_SNAPSHOT: VaultDetailSnapshot = {
  vault: null,
  vaultTokenBalanceBaseUnits: BigInt(0),
  beneficiaries: [],
  recentSignatures: [],
  userUsdcBalanceBaseUnits: null,
  hasUserUsdcAta: false,
  notFoundError: null,
};

export interface UseVaultDetailResult {
  configured: boolean;
  loading: boolean;
  error: string | null;
  vault: ArkaVaultAccount | null;
  vaultTokenBalanceBaseUnits: bigint;
  beneficiaries: ArkaBeneficiaryAccount[];
  recentSignatures: VaultRecentSignature[];
  userUsdcBalanceBaseUnits: bigint | null;
  hasUserUsdcAta: boolean;
  isAuthority: boolean;
  depositTx: TxActionState;
  beneficiaryTx: TxActionState;
  closeTx: TxActionState;
  refresh: () => Promise<void>;
  submitDeposit: (amountInput: string) => Promise<boolean>;
  submitAddBeneficiary: (
    walletInput: string,
    percentInput: string,
  ) => Promise<boolean>;
  submitCloseVault: () => Promise<boolean>;
}

/**
 * Carga y opera una bóveda específica (depósito, beneficiarios, cierre y lectura real).
 */
export function useVaultDetail(vaultAddressStr: string): UseVaultDetailResult {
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
  const vaultPubkey = useMemo(
    () => parseSolanaPublicKey(vaultAddressStr),
    [vaultAddressStr],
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

  const depositTx = useTxAction();
  const beneficiaryTx = useTxAction();
  const closeTx = useTxAction();

  const fetcher = useCallback(async (): Promise<VaultDetailSnapshot> => {
    if (!programPubkey || !vaultPubkey) {
      return EMPTY_DETAIL_SNAPSHOT;
    }

    const vaultAccount = await fetchVaultByAddress(
      connection,
      programPubkey,
      vaultPubkey,
    );

    if (!vaultAccount) {
      return {
        ...EMPTY_DETAIL_SNAPSHOT,
        notFoundError: "Esta bóveda no existe en Devnet o ya fue cerrada.",
      };
    }

    const [tokenBalance, beneficiaryList, sigs, walletUsdc] = await Promise.all(
      [
        fetchTokenAccountBaseUnits(connection, vaultAccount.vaultToken),
        fetchBeneficiariesForVault(connection, programPubkey, vaultPubkey),
        connection.getSignaturesForAddress(vaultPubkey, { limit: 8 }),
        publicKey
          ? fetchWalletUsdcBaseUnits(connection, publicKey, vaultAccount.mint)
          : Promise.resolve(null),
      ],
    );

    return {
      vault: vaultAccount,
      vaultTokenBalanceBaseUnits: tokenBalance ?? BigInt(0),
      beneficiaries: beneficiaryList,
      recentSignatures: sigs.map((item) => ({
        signature: item.signature,
        blockTime: item.blockTime ?? null,
        failed: item.err !== null,
      })),
      userUsdcBalanceBaseUnits: walletUsdc ? walletUsdc.balanceBaseUnits : null,
      hasUserUsdcAta: walletUsdc ? walletUsdc.exists : false,
      notFoundError: null,
    };
  }, [connection, programPubkey, publicKey, vaultPubkey]);

  const { data, loading, error: rpcError, refresh } = useAsyncResource(
    EMPTY_DETAIL_SNAPSHOT,
    Boolean(programPubkey && vaultPubkey),
    fetcher,
    "No se pudo cargar la información on-chain de la bóveda.",
  );

  const configOrParamError = !programPubkey
    ? "Falta configurar NEXT_PUBLIC_PROGRAM_ID en .env.local."
    : !vaultPubkey
      ? "La dirección de la bóveda no es válida."
      : null;

  const vault = data.vault;
  const isAuthority = Boolean(
    vault && publicKey && vault.authority.equals(publicKey),
  );

  const submitDeposit = useCallback(
    async (amountInput: string): Promise<boolean> => {
      if (!programPubkey || !vault) {
        depositTx.setError("La bóveda no está disponible.");
        return false;
      }
      if (!signer) {
        depositTx.setError("Conecta tu wallet en Devnet para aportar USDC.");
        return false;
      }
      if (vault.status !== "active") {
        depositTx.setError(
          "Esta bóveda ya fue activada; no admite nuevos depósitos.",
        );
        return false;
      }

      const validated = validateDepositInput(
        amountInput,
        data.hasUserUsdcAta ? data.userUsdcBalanceBaseUnits : BigInt(0),
      );
      if (!validated.ok) {
        depositTx.setError(validated.error);
        return false;
      }

      const ok = await depositTx.execute(async () => {
        const transaction = await createDepositTransaction(connection, {
          programId: programPubkey,
          depositor: signer.publicKey,
          vault,
          amountBaseUnits: validated.value,
        });
        const { signature } = await signSendAndConfirmTransaction(
          connection,
          signer,
          transaction,
        );
        return {
          signature,
          successMessage: "Aporte en USDC confirmado en Solana Devnet.",
        };
      });

      if (ok) {
        await refresh();
      }
      return ok;
    },
    [
      connection,
      data.hasUserUsdcAta,
      data.userUsdcBalanceBaseUnits,
      depositTx,
      programPubkey,
      refresh,
      signer,
      vault,
    ],
  );

  const submitAddBeneficiary = useCallback(
    async (walletInput: string, percentInput: string): Promise<boolean> => {
      if (!programPubkey || !vault) {
        beneficiaryTx.setError("La bóveda no está disponible.");
        return false;
      }
      if (!signer || !isAuthority) {
        beneficiaryTx.setError(
          "Solo la cuenta creadora de la bóveda puede registrar beneficiarios.",
        );
        return false;
      }
      if (vault.status !== "active") {
        beneficiaryTx.setError(
          "No se pueden agregar beneficiarios después de activada la bóveda.",
        );
        return false;
      }

      const validated = validateAddBeneficiaryInput({
        walletInput,
        percentInput,
        currentTotalBps: vault.totalSharesBps,
        existingWallets: data.beneficiaries.map((b) => b.wallet.toBase58()),
      });
      if (!validated.ok) {
        beneficiaryTx.setError(validated.error);
        return false;
      }

      const beneficiaryPubkey = parseSolanaPublicKey(
        validated.value.walletAddress,
      );
      if (!beneficiaryPubkey) {
        beneficiaryTx.setError("Dirección de beneficiario inválida.");
        return false;
      }

      const ok = await beneficiaryTx.execute(async () => {
        const { transaction } = createAddBeneficiaryTransaction({
          programId: programPubkey,
          authority: signer.publicKey,
          vaultPda: vault.address,
          beneficiaryWallet: beneficiaryPubkey,
          shareBps: validated.value.shareBps,
        });
        const { signature } = await signSendAndConfirmTransaction(
          connection,
          signer,
          transaction,
        );
        return {
          signature,
          successMessage: "Beneficiario registrado on-chain.",
        };
      });

      if (ok) {
        await refresh();
      }
      return ok;
    },
    [
      beneficiaryTx,
      connection,
      data.beneficiaries,
      isAuthority,
      programPubkey,
      refresh,
      signer,
      vault,
    ],
  );

  const submitCloseVault = useCallback(async (): Promise<boolean> => {
    if (!programPubkey || !vault) {
      closeTx.setError("La bóveda no está disponible.");
      return false;
    }
    if (!signer || !isAuthority) {
      closeTx.setError(
        "Solo la cuenta creadora puede cerrar o cancelar esta bóveda.",
      );
      return false;
    }

    const ok = await closeTx.execute(async () => {
      const transaction = await createCloseVaultTransaction(connection, {
        programId: programPubkey,
        authority: signer.publicKey,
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
          "Bóveda cerrada y fondos reembolsados en Solana Devnet.",
      };
    });

    if (ok) {
      await refresh();
    }
    return ok;
  }, [closeTx, connection, isAuthority, programPubkey, refresh, signer, vault]);

  return {
    configured: Boolean(programPubkey),
    loading,
    error: configOrParamError ?? rpcError ?? data.notFoundError,
    vault,
    vaultTokenBalanceBaseUnits: data.vaultTokenBalanceBaseUnits,
    beneficiaries: data.beneficiaries,
    recentSignatures: data.recentSignatures,
    userUsdcBalanceBaseUnits: data.userUsdcBalanceBaseUnits,
    hasUserUsdcAta: data.hasUserUsdcAta,
    isAuthority,
    depositTx: depositTx.state,
    beneficiaryTx: beneficiaryTx.state,
    closeTx: closeTx.state,
    refresh,
    submitDeposit,
    submitAddBeneficiary,
    submitCloseVault,
  };
}

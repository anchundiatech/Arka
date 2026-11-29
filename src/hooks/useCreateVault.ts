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
  createInitializeVaultTransaction,
  fetchOrganization,
} from "@/lib/solana/program";
import type { ArkaOrganizationAccount } from "@/lib/solana/idl";
import {
  validateVaultCreationInput,
  type VaultCreationInput,
} from "@/lib/solana/vault-validation";
import { useAsyncResource } from "./useAsyncResource";
import { useTxAction, type TxActionState } from "./useTxAction";

export interface UseCreateVaultResult {
  configured: boolean;
  connected: boolean;
  organization: ArkaOrganizationAccount | null;
  checkingOrganization: boolean;
  txState: TxActionState;
  createdVaultAddress: string | null;
  submitCreateVault: (input: VaultCreationInput) => Promise<string | null>;
  resetTx: () => void;
}

/**
 * Orquesta la validación, verificación de organización y creación de bóveda on-chain.
 */
export function useCreateVault(): UseCreateVaultResult {
  const { connection } = useConnection();
  const { publicKey, signTransaction, signAllTransactions } = useWallet();
  const tx = useTxAction();

  const publicConfig = useMemo(() => getPublicConfig(), []);
  const programPubkey = useMemo(
    () =>
      publicConfig.programId
        ? parseSolanaPublicKey(publicConfig.programId)
        : null,
    [publicConfig.programId],
  );
  const mintPubkey = useMemo(
    () =>
      publicConfig.usdcMint
        ? parseSolanaPublicKey(publicConfig.usdcMint)
        : null,
    [publicConfig.usdcMint],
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

  const [createdVaultAddress, setCreatedVaultAddress] = useState<string | null>(
    null,
  );

  const fetchOrg = useCallback(async () => {
    if (!programPubkey || !publicKey) {
      return null;
    }
    return fetchOrganization(connection, programPubkey, publicKey);
  }, [connection, programPubkey, publicKey]);

  const { data: organization, loading: checkingOrganization } =
    useAsyncResource<ArkaOrganizationAccount | null>(
      null,
      Boolean(programPubkey && publicKey),
      fetchOrg,
      "No se pudo verificar el estado de la organización.",
    );

  const submitCreateVault = useCallback(
    async (input: VaultCreationInput): Promise<string | null> => {
      if (!programPubkey || !mintPubkey) {
        tx.setError(
          "Falta configurar NEXT_PUBLIC_PROGRAM_ID o NEXT_PUBLIC_USDC_MINT.",
        );
        return null;
      }

      if (!signer) {
        tx.setError("Conecta tu cuenta firmante en Solana Devnet para continuar.");
        return null;
      }

      if (!organization || !organization.active) {
        tx.setError(
          "Tu cuenta no figura como organización activa en el contrato. Solicita su registro antes de crear bóvedas.",
        );
        return null;
      }

      const validated = validateVaultCreationInput(input);
      if (!validated.ok) {
        tx.setError(validated.error);
        return null;
      }

      let resultingVaultAddress: string | null = null;
      setCreatedVaultAddress(null);

      const ok = await tx.execute(async () => {
        const { transaction, vaultPda } = createInitializeVaultTransaction({
          programId: programPubkey,
          authority: signer.publicKey,
          mint: mintPubkey,
          vaultId: validated.value.vaultId,
          thresholdMm: validated.value.thresholdMm,
          windowDays: validated.value.windowDays,
          regionId: validated.value.regionId,
        });

        const { signature } = await signSendAndConfirmTransaction(
          connection,
          signer,
          transaction,
        );

        resultingVaultAddress = vaultPda.toBase58();
        setCreatedVaultAddress(resultingVaultAddress);

        return {
          signature,
          successMessage: "Bóveda creada y confirmada en Solana Devnet.",
        };
      });

      return ok ? resultingVaultAddress : null;
    },
    [connection, mintPubkey, organization, programPubkey, signer, tx],
  );

  return {
    configured: Boolean(programPubkey && mintPubkey),
    connected: Boolean(signer),
    organization,
    checkingOrganization,
    txState: tx.state,
    createdVaultAddress,
    submitCreateVault,
    resetTx: tx.reset,
  };
}

"use client";

import { useCallback, useMemo, useState } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { getPublicConfig } from "@/lib/config/env";
import {
  parseSolanaPublicKey,
  signSendAndConfirmTransaction,
} from "@/lib/solana/signer";
import { useArkaSigner } from "./useArkaSigner";
import {
  createInitializeVaultTransaction,
  fetchOrganization,
} from "@/lib/solana/program";
import { writeVaultAlias } from "@/lib/solana/vault-aliases";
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
  organizationError: string | null;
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
  const { signer } = useArkaSigner();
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

  const [createdVaultAddress, setCreatedVaultAddress] = useState<string | null>(
    null,
  );

  const fetchOrg = useCallback(async () => {
    if (!programPubkey || !signer) {
      return null;
    }
    return fetchOrganization(connection, programPubkey, signer.publicKey);
  }, [connection, programPubkey, signer]);

  const {
    data: organization,
    loading: checkingOrganization,
    error: organizationError,
  } = useAsyncResource<ArkaOrganizationAccount | null>(
    null,
    Boolean(programPubkey && signer),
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
        tx.setError("Conecta tu billetera digital para confirmar esta operación.");
        return null;
      }

      if (!organization || !organization.active) {
        tx.setError(
          "tu organización aún no está autorizada. Solicita su registro antes de crear bóvedas.",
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
        writeVaultAlias(resultingVaultAddress, input.alias ?? "");
        setCreatedVaultAddress(resultingVaultAddress);

        return {
          signature,
          successMessage:
            "¡Bóveda creada! Ya puedes aportar fondos y registrar beneficiarios.",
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
    organizationError,
    checkingOrganization,
    txState: tx.state,
    createdVaultAddress,
    submitCreateVault,
    resetTx: tx.reset,
  };
}

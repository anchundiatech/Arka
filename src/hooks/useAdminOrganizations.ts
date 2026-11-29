"use client";

import { useCallback, useMemo } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { getPublicConfig } from "@/lib/config/env";
import {
  parseSolanaPublicKey,
  signSendAndConfirmTransaction,
} from "@/lib/solana/signer";
import { useArkaSigner } from "./useArkaSigner";
import {
  createRegisterOrganizationTransaction,
  createRevokeOrganizationTransaction,
  fetchGlobalConfig,
  fetchOrganization,
} from "@/lib/solana/program";
import type {
  ArkaGlobalConfigAccount,
  ArkaOrganizationAccount,
} from "@/lib/solana/idl";
import { useAsyncResource } from "./useAsyncResource";
import { useTxAction, type TxActionState } from "./useTxAction";

export interface UseAdminOrganizationsResult {
  configured: boolean;
  connected: boolean;
  signerAddress: string | null;
  adminAddress: string | null;
  isAdmin: boolean;
  loadingConfig: boolean;
  configError: string | null;
  txState: TxActionState;
  lookupOrganization: (
    address: string,
  ) => Promise<ArkaOrganizationAccount | null>;
  submitRegister: (orgAddress: string) => Promise<boolean>;
  submitRevoke: (orgAddress: string) => Promise<boolean>;
  resetTx: () => void;
}

/**
 * Administra el registro/revocación de organizaciones (`registerOrganization`,
 * `revokeOrganization` del IDL). Solo la cuenta `admin` de GlobalConfig puede
 * confirmar estas transacciones en Devnet; cualquier otra firma será rechazada
 * on-chain, así que `isAdmin` es solo una guía de UI, no un control de acceso.
 */
export function useAdminOrganizations(): UseAdminOrganizationsResult {
  const { connection } = useConnection();
  const { signer, address } = useArkaSigner();
  const tx = useTxAction();

  const publicConfig = useMemo(() => getPublicConfig(), []);
  const programPubkey = useMemo(
    () =>
      publicConfig.programId
        ? parseSolanaPublicKey(publicConfig.programId)
        : null,
    [publicConfig.programId],
  );

  const fetchConfig = useCallback(async () => {
    if (!programPubkey) {
      return null;
    }
    return fetchGlobalConfig(connection, programPubkey);
  }, [connection, programPubkey]);

  const {
    data: config,
    loading: loadingConfig,
    error: configError,
  } = useAsyncResource<ArkaGlobalConfigAccount | null>(
    null,
    Boolean(programPubkey),
    fetchConfig,
    "No se pudo consultar la configuración global del programa en Devnet.",
  );

  const adminAddress = config?.admin.toBase58() ?? null;
  const isAdmin = Boolean(address && adminAddress && address === adminAddress);

  const lookupOrganization = useCallback(
    async (orgAddress: string): Promise<ArkaOrganizationAccount | null> => {
      if (!programPubkey) {
        return null;
      }
      const parsed = parseSolanaPublicKey(orgAddress);
      if (!parsed) {
        return null;
      }
      return fetchOrganization(connection, programPubkey, parsed);
    },
    [connection, programPubkey],
  );

  const submitRegister = useCallback(
    async (orgAddress: string): Promise<boolean> => {
      if (!programPubkey) {
        tx.setError("Falta configurar NEXT_PUBLIC_PROGRAM_ID.");
        return false;
      }
      if (!signer) {
        tx.setError("Conecta la cuenta administradora para continuar.");
        return false;
      }
      const orgPubkey = parseSolanaPublicKey(orgAddress);
      if (!orgPubkey) {
        tx.setError("La dirección de la organización no es válida.");
        return false;
      }

      return tx.execute(async () => {
        const { transaction } = createRegisterOrganizationTransaction({
          programId: programPubkey,
          admin: signer.publicKey,
          org: orgPubkey,
        });
        const { signature } = await signSendAndConfirmTransaction(
          connection,
          signer,
          transaction,
        );
        return {
          signature,
          successMessage:
            "Organización autorizada. Ya puede crear bóvedas en Devnet.",
        };
      });
    },
    [connection, programPubkey, signer, tx],
  );

  const submitRevoke = useCallback(
    async (orgAddress: string): Promise<boolean> => {
      if (!programPubkey) {
        tx.setError("Falta configurar NEXT_PUBLIC_PROGRAM_ID.");
        return false;
      }
      if (!signer) {
        tx.setError("Conecta la cuenta administradora para continuar.");
        return false;
      }
      const orgPubkey = parseSolanaPublicKey(orgAddress);
      if (!orgPubkey) {
        tx.setError("La dirección de la organización no es válida.");
        return false;
      }

      return tx.execute(async () => {
        const { transaction } = createRevokeOrganizationTransaction({
          programId: programPubkey,
          admin: signer.publicKey,
          org: orgPubkey,
        });
        const { signature } = await signSendAndConfirmTransaction(
          connection,
          signer,
          transaction,
        );
        return {
          signature,
          successMessage: "Autorización revocada en Devnet.",
        };
      });
    },
    [connection, programPubkey, signer, tx],
  );

  return {
    configured: Boolean(programPubkey),
    connected: Boolean(signer),
    signerAddress: address,
    adminAddress,
    isAdmin,
    loadingConfig,
    configError,
    txState: tx.state,
    lookupOrganization,
    submitRegister,
    submitRevoke,
    resetTx: tx.reset,
  };
}

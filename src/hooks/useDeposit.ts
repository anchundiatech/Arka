"use client";

import { useCallback } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { getPublicConfig } from "@/lib/config/env";
import {
  parseSolanaPublicKey,
  signSendAndConfirmTransaction,
} from "@/lib/solana/signer";
import { createDepositTransaction } from "@/lib/solana/program";
import type { ArkaVaultAccount } from "@/lib/solana/idl";
import { validateDepositInput } from "@/lib/solana/vault-validation";
import { useArkaSigner } from "./useArkaSigner";
import { useTxAction, type TxActionState } from "./useTxAction";

export interface UseDepositResult {
  txState: TxActionState;
  submitDeposit: (amountInput: string) => Promise<boolean>;
}

export function useDeposit(
  vault: ArkaVaultAccount | null,
  refresh: () => Promise<void>,
  userUsdcBalanceBaseUnits: bigint | null,
  hasUserUsdcAta: boolean,
): UseDepositResult {
  const { connection } = useConnection();
  const { signer } = useArkaSigner();
  const publicConfig = getPublicConfig();
  const tx = useTxAction();

  const submitDeposit = useCallback(
    async (amountInput: string): Promise<boolean> => {
      const programId = publicConfig.programId
        ? parseSolanaPublicKey(publicConfig.programId)
        : null;
      if (!programId || !vault) {
        tx.setError("La bóveda no está disponible.");
        return false;
      }
      if (!signer) {
        tx.setError("Conecta tu billetera digital para confirmar esta operación.");
        return false;
      }
      if (vault.status !== "active") {
        tx.setError(
          "Esta bóveda ya fue activada; no admite nuevos depósitos.",
        );
        return false;
      }

      const validated = validateDepositInput(
        amountInput,
        hasUserUsdcAta ? userUsdcBalanceBaseUnits : BigInt(0),
      );
      if (!validated.ok) {
        tx.setError(validated.error);
        return false;
      }

      const ok = await tx.execute(async () => {
        const transaction = await createDepositTransaction(connection, {
          programId,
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
          successMessage: "¡Gracias! Tu aporte quedó registrado.",
        };
      });

      if (ok) {
        await refresh();
      }
      return ok;
    },
    [
      connection,
      hasUserUsdcAta,
      publicConfig.programId,
      refresh,
      signer,
      tx,
      userUsdcBalanceBaseUnits,
      vault,
    ],
  );

  return { txState: tx.state, submitDeposit };
}

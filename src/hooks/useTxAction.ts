"use client";

import { useCallback, useState } from "react";
import { getExplorerTxUrl } from "@/lib/config/constants";
import { getPublicConfig } from "@/lib/config/env";
import { parseArkaProgramError } from "@/lib/solana/idl";

export interface TxActionState {
  status: "idle" | "loading" | "success" | "error";
  signature: string | null;
  explorerUrl: string | null;
  successMessage: string | null;
  errorMessage: string | null;
}

const INITIAL_STATE: TxActionState = {
  status: "idle",
  signature: null,
  explorerUrl: null,
  successMessage: null,
  errorMessage: null,
};

export interface UseTxActionResult {
  state: TxActionState;
  isLoading: boolean;
  reset: () => void;
  setError: (message: string) => void;
  execute: (
    action: () => Promise<{ signature: string; successMessage: string }>,
  ) => Promise<boolean>;
}

/**
 * Encapsula los estados de carga, error y éxito (con enlace a Solana Explorer)
 * para todas las transacciones del programa ARKA.
 */
export function useTxAction(): UseTxActionResult {
  const [state, setState] = useState<TxActionState>(INITIAL_STATE);

  const reset = useCallback(() => {
    setState(INITIAL_STATE);
  }, []);

  const setError = useCallback((message: string) => {
    setState({
      status: "error",
      signature: null,
      explorerUrl: null,
      successMessage: null,
      errorMessage: message,
    });
  }, []);

  const execute = useCallback(
    async (
      action: () => Promise<{ signature: string; successMessage: string }>,
    ): Promise<boolean> => {
      setState({
        status: "loading",
        signature: null,
        explorerUrl: null,
        successMessage: null,
        errorMessage: null,
      });

      try {
        const { signature, successMessage } = await action();
        const { solanaNetwork } = getPublicConfig();
        setState({
          status: "success",
          signature,
          explorerUrl: getExplorerTxUrl(signature, solanaNetwork),
          successMessage,
          errorMessage: null,
        });
        return true;
      } catch (err) {
        setState({
          status: "error",
          signature: null,
          explorerUrl: null,
          successMessage: null,
          errorMessage: parseArkaProgramError(err),
        });
        return false;
      }
    },
    [],
  );

  return {
    state,
    isLoading: state.status === "loading",
    reset,
    setError,
    execute,
  };
}

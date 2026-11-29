"use client";

import { useMemo } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useArkaAuth } from "./useArkaAuth";
import {
  createDevnetAnchorSigner,
  createPollarAnchorSigner,
  parseSolanaPublicKey,
  type DevnetAnchorSigner,
} from "@/lib/solana/signer";

export type ArkaSignerSource = "pollar" | "wallet";

export interface UseArkaSignerResult {
  signer: DevnetAnchorSigner | null;
  address: string | null;
  source: ArkaSignerSource | null;
}

export function useArkaSigner(): UseArkaSignerResult {
  const { canSignWithPollar, pollarSolanaAddress, signWithPollar } =
    useArkaAuth();
  const { publicKey, signTransaction, signAllTransactions } = useWallet();

  const pollarSigner = useMemo(() => {
    if (!canSignWithPollar || !signWithPollar) {
      return null;
    }
    const parsed = parseSolanaPublicKey(pollarSolanaAddress ?? "");
    if (!parsed) {
      return null;
    }
    return createPollarAnchorSigner({
      publicKey: parsed,
      signTransaction: signWithPollar,
    });
  }, [canSignWithPollar, pollarSolanaAddress, signWithPollar]);

  const walletSigner = useMemo(
    () =>
      createDevnetAnchorSigner({
        publicKey,
        signTransaction,
        signAllTransactions,
      }),
    [publicKey, signAllTransactions, signTransaction],
  );

  const signer = pollarSigner ?? walletSigner;

  return {
    signer,
    address: signer?.publicKey.toBase58() ?? null,
    source: pollarSigner ? "pollar" : walletSigner ? "wallet" : null,
  };
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletReadyState, type WalletName } from "@solana/wallet-adapter-base";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import {
  buildDevnetProbeTransaction,
  createDevnetAnchorSigner,
  signSendAndConfirmTransaction,
  type DevnetAnchorSigner,
} from "@/lib/solana/signer";
import { getPublicConfig } from "@/lib/config/env";
import { getExplorerTxUrl } from "@/lib/config/constants";

export interface AvailableWalletOption {
  name: WalletName;
  icon: string;
  installed: boolean;
}

export interface DevnetSignTestState {
  status: "idle" | "signing" | "success" | "error";
  signature: string | null;
  explorerUrl: string | null;
  error: string | null;
}

export interface UseDevnetSignerResult {
  connected: boolean;
  connecting: boolean;
  address: string | null;
  walletName: string | null;
  solBalance: number | null;
  loadingBalance: boolean;
  availableWallets: AvailableWalletOption[];
  anchorSigner: DevnetAnchorSigner | null;
  connectWallet: (name: WalletName) => Promise<void>;
  disconnectWallet: () => Promise<void>;
  refreshSolBalance: () => Promise<void>;
  signTestState: DevnetSignTestState;
  runDevnetSignTest: () => Promise<void>;
  walletError: string | null;
}

/**
 * Gestiona la wallet estándar de Solana (Phantom, Solflare, etc.) para firmar
 * instrucciones Anchor en Devnet dentro del modelo híbrido con Pollar.
 */
export function useDevnetSigner(): UseDevnetSignerResult {
  const { connection } = useConnection();
  const {
    wallets,
    wallet,
    publicKey,
    connected,
    connecting,
    select,
    connect,
    disconnect,
    signTransaction,
    signAllTransactions,
  } = useWallet();

  const [solBalance, setSolBalance] = useState<number | null>(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);
  const pendingConnectRef = useRef<WalletName | null>(null);
  const [signTestState, setSignTestState] = useState<DevnetSignTestState>({
    status: "idle",
    signature: null,
    explorerUrl: null,
    error: null,
  });

  const availableWallets = useMemo<AvailableWalletOption[]>(() => {
    return wallets.map((item) => ({
      name: item.adapter.name,
      icon: item.adapter.icon,
      installed:
        item.readyState === WalletReadyState.Installed ||
        item.readyState === WalletReadyState.Loadable,
    }));
  }, [wallets]);

  const anchorSigner = useMemo(
    () =>
      createDevnetAnchorSigner({
        publicKey,
        signTransaction,
        signAllTransactions,
      }),
    [publicKey, signAllTransactions, signTransaction],
  );

  const refreshSolBalance = useCallback(async () => {
    if (!publicKey) {
      setSolBalance(null);
      return;
    }
    setLoadingBalance(true);
    try {
      const lamports = await connection.getBalance(publicKey, "confirmed");
      setSolBalance(lamports / LAMPORTS_PER_SOL);
      setWalletError(null);
    } catch {
      setWalletError("No se pudo consultar el saldo SOL en Devnet.");
    } finally {
      setLoadingBalance(false);
    }
  }, [connection, publicKey]);

  useEffect(() => {
    if (!publicKey) {
      return;
    }
    let cancelled = false;
    connection
      .getBalance(publicKey, "confirmed")
      .then((lamports) => {
        if (!cancelled) {
          setSolBalance(lamports / LAMPORTS_PER_SOL);
          setWalletError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setWalletError("No se pudo consultar el saldo SOL en Devnet.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [connection, publicKey]);

  const connectWallet = useCallback(
    async (name: WalletName) => {
      setWalletError(null);
      if (wallet?.adapter.name === name) {
        try {
          await connect();
        } catch (err) {
          const message =
            err instanceof Error
              ? err.message
              : "No se pudo conectar la wallet Solana.";
          setWalletError(message);
        }
        return;
      }

      pendingConnectRef.current = name;
      select(name);
    },
    [connect, select, wallet?.adapter.name],
  );

  useEffect(() => {
    const targetName = pendingConnectRef.current;
    if (!targetName || wallet?.adapter.name !== targetName) {
      return;
    }
    pendingConnectRef.current = null;
    void connect().catch((err: unknown) => {
      const message =
        err instanceof Error
          ? err.message
          : "No se pudo conectar la wallet Solana.";
      setWalletError(message);
    });
  }, [connect, wallet?.adapter.name]);

  const disconnectWallet = useCallback(async () => {
    setWalletError(null);
    setSignTestState({
      status: "idle",
      signature: null,
      explorerUrl: null,
      error: null,
    });
    await disconnect();
  }, [disconnect]);

  const runDevnetSignTest = useCallback(async () => {
    if (!anchorSigner) {
      setSignTestState({
        status: "error",
        signature: null,
        explorerUrl: null,
        error: "Conecta primero una wallet compatible en Devnet.",
      });
      return;
    }

    setSignTestState({
      status: "signing",
      signature: null,
      explorerUrl: null,
      error: null,
    });

    try {
      const tx = await buildDevnetProbeTransaction(
        connection,
        anchorSigner.publicKey,
      );
      const { signature } = await signSendAndConfirmTransaction(
        connection,
        anchorSigner,
        tx,
      );
      const { solanaNetwork } = getPublicConfig();
      setSignTestState({
        status: "success",
        signature,
        explorerUrl: getExplorerTxUrl(signature, solanaNetwork),
        error: null,
      });
      await refreshSolBalance();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "No se pudo firmar o confirmar la transacción en Devnet.";
      setSignTestState({
        status: "error",
        signature: null,
        explorerUrl: null,
        error: message,
      });
    }
  }, [anchorSigner, connection, refreshSolBalance]);

  return {
    connected,
    connecting,
    address: publicKey?.toBase58() ?? null,
    walletName: wallet?.adapter.name ?? null,
    solBalance: publicKey ? solBalance : null,
    loadingBalance,
    availableWallets,
    anchorSigner,
    connectWallet,
    disconnectWallet,
    refreshSolBalance,
    signTestState,
    runDevnetSignTest,
    walletError,
  };
}

"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { PollarProvider, usePollar } from "@pollar/react";
import type { AuthState } from "@pollar/core";
import { solanaWalletStandardAdapters } from "@pollar/solana-wallet-standard-adapter";
import {
  ConnectionProvider,
  WalletProvider,
} from "@solana/wallet-adapter-react";
import { getPublicConfig } from "@/lib/config/env";
import {
  deriveEmailLoginPhase,
  formatPollarAuthError,
} from "@/lib/auth/pollar-helpers";
import {
  ArkaAuthContext,
  type ArkaAuthContextValue,
} from "./ArkaAuthContext";

const subscribeClientOnly = () => () => {};
const getClientMountedSnapshot = () => true;
const getServerMountedSnapshot = () => false;

function PollarAuthBridge({ children }: { children: ReactNode }) {
  const {
    isAuthenticated,
    verified,
    login,
    getClient,
    configStatus,
    retryConfig,
  } = usePollar();

  const client = getClient();

  const [authState, setAuthState] = useState<AuthState>(() =>
    client.getAuthState(),
  );

  useEffect(() => {
    return client.onAuthStateChange((nextState) => {
      setAuthState(nextState);
    });
  }, [client]);

  const sendEmailCode = useCallback(
    (email: string) => {
      login({ provider: "email", email: email.trim() });
    },
    [login],
  );

  const verifyEmailCode = useCallback(
    (code: string) => {
      client.verifyEmailCode(code.trim());
    },
    [client],
  );

  const cancelLogin = useCallback(() => {
    client.cancelLogin();
  }, [client]);

  const logout = useCallback(async () => {
    await client.logout();
  }, [client]);

  const loginWithSolana = useCallback(
    (provider: string) => {
      login({ provider });
    },
    [login],
  );

  const externalSolanaAddress = useMemo(() => {
    const wallet = client.getWallet();
    if (wallet?.chain !== "SOLANA" || wallet.custody !== "external") {
      return null;
    }
    return wallet.address;
  }, [authState, client, isAuthenticated]);

  const solanaAdapters = useMemo(
    () =>
      client
        .listWalletAdapters()
        .filter((item) => item.chain === "SOLANA")
        .map((item) => ({
          id: item.id,
          label: item.meta.label,
          iconUrl: item.meta.iconUrl ?? null,
        })),
    [client],
  );

  const signWithPollar = useMemo(
    () =>
      externalSolanaAddress
        ? (transaction: string) => client.signSolanaTransaction(transaction)
        : null,
    [client, externalSolanaAddress],
  );

  const value = useMemo<ArkaAuthContextValue>(() => {
    const profile = client.getUserProfile();
    const pendingEmail =
      authState.step === "sending_email" ||
      authState.step === "entering_code" ||
      authState.step === "verifying_email_code"
        ? authState.email
        : authState.step === "error"
          ? (authState.email ?? null)
          : null;

    const errorMessage =
      authState.step === "error"
        ? formatPollarAuthError(authState.errorCode, authState.message)
        : null;

    return {
      configured: true,
      configStatus,
      phase: deriveEmailLoginPhase(authState),
      isAuthenticated,
      verified,
      email: profile?.mail ?? profile?.providers.email?.address ?? null,
      pendingEmail,
      pollarSolanaAddress: externalSolanaAddress,
      canSignWithPollar: Boolean(externalSolanaAddress && signWithPollar),
      solanaAdapters,
      loginWithSolana,
      signWithPollar,
      errorMessage,
      sendEmailCode,
      verifyEmailCode,
      cancelLogin,
      logout,
      retryConfig,
    };
  }, [
    authState,
    cancelLogin,
    client,
    configStatus,
    externalSolanaAddress,
    isAuthenticated,
    loginWithSolana,
    logout,
    retryConfig,
    sendEmailCode,
    signWithPollar,
    solanaAdapters,
    verified,
    verifyEmailCode,
  ]);

  return (
    <ArkaAuthContext.Provider value={value}>
      {children}
    </ArkaAuthContext.Provider>
  );
}

/**
 * Proveedor raíz cliente: conecta Solana Devnet (Wallet Standard) y Pollar Auth (Email OTP).
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const publicConfig = useMemo(() => getPublicConfig(), []);
  const isClient = useSyncExternalStore(
    subscribeClientOnly,
    getClientMountedSnapshot,
    getServerMountedSnapshot,
  );

  const fallbackAuthValue = useMemo<ArkaAuthContextValue>(
    () => ({
      configured: Boolean(publicConfig.pollarPublishableKey),
      configStatus: publicConfig.pollarPublishableKey ? "loading" : "unconfigured",
      phase: "idle",
      isAuthenticated: false,
      verified: false,
      email: null,
      pendingEmail: null,
      pollarSolanaAddress: null,
      canSignWithPollar: false,
      solanaAdapters: [],
      loginWithSolana: () => {},
      signWithPollar: null,
      errorMessage: publicConfig.pollarPublishableKey
        ? null
        : "Falta configurar NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY en .env.local para habilitar el acceso por correo.",
      sendEmailCode: () => {},
      verifyEmailCode: () => {},
      cancelLogin: () => {},
      logout: async () => {},
      retryConfig: () => {},
    }),
    [publicConfig.pollarPublishableKey],
  );

  const pollarClientConfig = useMemo(() => {
    const apiKey = publicConfig.pollarPublishableKey;
    if (!apiKey) {
      return null;
    }
    return {
      apiKey,
      walletAdapters: isClient ? [...solanaWalletStandardAdapters()] : [],
    };
  }, [isClient, publicConfig.pollarPublishableKey]);

  const content =
    isClient && pollarClientConfig ? (
      <PollarProvider client={pollarClientConfig}>
        <PollarAuthBridge>{children}</PollarAuthBridge>
      </PollarProvider>
    ) : (
      <ArkaAuthContext.Provider value={fallbackAuthValue}>
        {children}
      </ArkaAuthContext.Provider>
    );

  return (
    <ConnectionProvider endpoint={publicConfig.solanaRpcUrl}>
      <WalletProvider wallets={[]} autoConnect>
        {content}
      </WalletProvider>
    </ConnectionProvider>
  );
}

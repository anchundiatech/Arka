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
  deriveLastLoginProvider,
  formatPollarAuthError,
} from "@/lib/auth/pollar-helpers";
import { AutoLinkBeneficiaryWallet } from "@/components/auth/AutoLinkBeneficiaryWallet";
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

  const resendEmailCode = useCallback(
    (email: string) => {
      client.sendEmailCode(email.trim());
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

  /**
   * Pollar permite firmar transacciones Anchor arbitrarias (`signSolanaTransaction`)
   * únicamente cuando la wallet Solana de la sesión es `custody: "external"`
   * (una wallet tipo Phantom/Solflare conectada de verdad). Las wallets
   * embebidas (`internal`) o passkey (`smart`) de Pollar solo saben construir
   * pagos simples predefinidos (`operation: "payment"`), no las instrucciones
   * personalizadas que usa el programa de ARKA (crear bóveda, depositar,
   * agregar beneficiario, cobrar, etc.). Por eso aquí solo se reconoce
   * `external`: usarla para cualquier otra custodia produce el error del SDK
   * `Wallet "none" cannot sign a Solana transaction.` al intentar firmar.
   */
  const solanaWallets = useMemo(() => {
    if (!isAuthenticated) {
      return [];
    }
    // `authState` entra en las dependencias a propósito: tras conectar una
    // wallet externa a través de Pollar (login SIWS), `isAuthenticated` puede
    // volverse true en un render anterior a que `client.getWallets()` ya
    // tenga esa wallet. Sin esto, este memo se queda con la lista vacía
    // (o desactualizada) para siempre, aunque el componente vuelva a
    // renderizarse cuando cambia `authState` — React no recalcula un memo
    // solo porque el componente se vuelva a renderizar, solo cuando cambia
    // alguna de sus dependencias.
    void authState;
    return client.getWallets().filter((item) => item.chain === "SOLANA");
  }, [authState, client, isAuthenticated]);

  const externalSolanaAddress =
    solanaWallets.find((item) => item.custody === "external")?.address ?? null;

  /**
   * Wallet embebida (`custody: "internal"`), creada automáticamente por
   * Pollar al validar el correo. Se expone solo para lectura/identificación
   * (ver `pollarEmbeddedAddress` en ArkaAuthContext) — nunca para firmar.
   */
  const embeddedSolanaAddress =
    solanaWallets.find((item) => item.custody === "internal")?.address ?? null;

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
        ? formatPollarAuthError(authState.errorCode)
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
      pollarEmbeddedAddress: embeddedSolanaAddress,
      canSignWithPollar: Boolean(externalSolanaAddress && signWithPollar),
      solanaAdapters,
      loginWithSolana,
      signWithPollar,
      errorMessage,
      lastLoginProvider: deriveLastLoginProvider(authState),
      sendEmailCode,
      resendEmailCode,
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
    embeddedSolanaAddress,
    externalSolanaAddress,
    isAuthenticated,
    loginWithSolana,
    logout,
    resendEmailCode,
    retryConfig,
    sendEmailCode,
    signWithPollar,
    solanaAdapters,
    verified,
    verifyEmailCode,
  ]);

  return (
    <ArkaAuthContext.Provider value={value}>
      <AutoLinkBeneficiaryWallet />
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
      pollarEmbeddedAddress: null,
      canSignWithPollar: false,
      solanaAdapters: [],
      loginWithSolana: () => {},
      signWithPollar: null,
      errorMessage: publicConfig.pollarPublishableKey
        ? null
        : "Falta configurar NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY en .env.local para habilitar el acceso por correo.",
      lastLoginProvider: null,
      sendEmailCode: () => {},
      resendEmailCode: () => {},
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

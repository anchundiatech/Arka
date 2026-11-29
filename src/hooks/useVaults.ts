"use client";

import { useCallback, useMemo } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { getPublicConfig } from "@/lib/config/env";
import { useArkaSigner } from "./useArkaSigner";
import { parseSolanaPublicKey } from "@/lib/solana/signer";
import {
  fetchOrganization,
  fetchTokenAccountBaseUnits,
  fetchVaultsByAuthority,
  fetchWalletUsdcBaseUnits,
} from "@/lib/solana/program";
import type {
  ArkaOrganizationAccount,
  ArkaVaultAccount,
} from "@/lib/solana/idl";
import { useAsyncResource } from "./useAsyncResource";

export interface VaultWithLiveBalance {
  vault: ArkaVaultAccount;
  tokenBalanceBaseUnits: bigint;
}

interface VaultsSnapshot {
  vaults: VaultWithLiveBalance[];
  organization: ArkaOrganizationAccount | null;
  usdcBalanceBaseUnits: bigint | null;
  hasUsdcAta: boolean;
}

const EMPTY_VAULTS_SNAPSHOT: VaultsSnapshot = {
  vaults: [],
  organization: null,
  usdcBalanceBaseUnits: null,
  hasUsdcAta: false,
};

export interface UseVaultsResult {
  configured: boolean;
  configError: string | null;
  loading: boolean;
  error: string | null;
  vaults: VaultWithLiveBalance[];
  totalReservedBaseUnits: bigint;
  organization: ArkaOrganizationAccount | null;
  usdcBalanceBaseUnits: bigint | null;
  hasUsdcAta: boolean;
  refresh: () => Promise<void>;
}

/**
 * Consulta las bóvedas creadas por la cuenta firmante y su saldo real on-chain.
 */
export function useVaults(): UseVaultsResult {
  const { connection } = useConnection();
  const { signer } = useArkaSigner();
  const publicKey = signer?.publicKey ?? null;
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

  const configured = Boolean(programPubkey && mintPubkey);
  const configError = !programPubkey
    ? "Falta configurar NEXT_PUBLIC_PROGRAM_ID en .env.local."
    : !mintPubkey
      ? "Falta configurar NEXT_PUBLIC_USDC_MINT en .env.local."
      : null;

  const fetcher = useCallback(async (): Promise<VaultsSnapshot> => {
    if (!programPubkey || !mintPubkey || !publicKey) {
      return EMPTY_VAULTS_SNAPSHOT;
    }

    const [rawVaults, orgAccount, walletUsdc] = await Promise.all([
      fetchVaultsByAuthority(connection, programPubkey, publicKey),
      fetchOrganization(connection, programPubkey, publicKey),
      fetchWalletUsdcBaseUnits(connection, publicKey, mintPubkey),
    ]);

    const balances = await Promise.all(
      rawVaults.map((v) => fetchTokenAccountBaseUnits(connection, v.vaultToken)),
    );

    return {
      vaults: rawVaults.map((vault, index) => ({
        vault,
        tokenBalanceBaseUnits: balances[index] ?? BigInt(0),
      })),
      organization: orgAccount,
      usdcBalanceBaseUnits: walletUsdc.balanceBaseUnits,
      hasUsdcAta: walletUsdc.exists,
    };
  }, [connection, mintPubkey, programPubkey, publicKey]);

  const { data, loading, error, refresh } = useAsyncResource(
    EMPTY_VAULTS_SNAPSHOT,
    Boolean(programPubkey && mintPubkey && publicKey),
    fetcher,
    "No pudimos cargar tus bóvedas. Inténtalo de nuevo.",
  );

  const totalReservedBaseUnits = useMemo(
    () =>
      data.vaults.reduce(
        (acc, item) => acc + item.tokenBalanceBaseUnits,
        BigInt(0),
      ),
    [data.vaults],
  );

  return {
    configured,
    configError,
    loading,
    error,
    vaults: data.vaults,
    totalReservedBaseUnits,
    organization: data.organization,
    usdcBalanceBaseUnits: data.usdcBalanceBaseUnits,
    hasUsdcAta: data.hasUsdcAta,
    refresh,
  };
}

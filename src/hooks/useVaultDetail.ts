"use client";

import { useVault, type UseVaultResult } from "./useVault";

export type { VaultRecentSignature } from "./useVault";

export type UseVaultDetailResult = UseVaultResult;

export function useVaultDetail(vaultAddressStr: string): UseVaultDetailResult {
  return useVault(vaultAddressStr);
}

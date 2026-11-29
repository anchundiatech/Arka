const STORAGE_PREFIX = "arka:vault-alias:";

export function readVaultAlias(vaultAddress: string): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage.getItem(`${STORAGE_PREFIX}${vaultAddress}`);
  } catch {
    return null;
  }
}

export function writeVaultAlias(vaultAddress: string, alias: string): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const key = `${STORAGE_PREFIX}${vaultAddress}`;
    const trimmed = alias.trim();
    if (trimmed) {
      window.localStorage.setItem(key, trimmed);
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    return;
  }
}

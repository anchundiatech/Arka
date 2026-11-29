export type SolanaCluster = "devnet" | "testnet" | "mainnet-beta";

/**
 * Decimales estándar del token SPL USDC en Solana.
 * Centralizado para evitar números mágicos en conversiones de montos.
 */
export const USDC_DECIMALS = 6;

export const USDC_UNITS_PER_TOKEN = 10 ** USDC_DECIMALS;

export const DEFAULT_SOLANA_NETWORK: SolanaCluster = "devnet";

export const DEFAULT_DEVNET_RPC_URL = "https://api.devnet.solana.com";

export const SOLANA_EXPLORER_BASE_URL = "https://explorer.solana.com";

/**
 * Construye la URL de verificación de una transacción en Solana Explorer.
 */
export function getExplorerTxUrl(
  signature: string,
  cluster: SolanaCluster = DEFAULT_SOLANA_NETWORK,
): string {
  const clusterParam =
    cluster === "mainnet-beta" ? "" : `?cluster=${encodeURIComponent(cluster)}`;
  return `${SOLANA_EXPLORER_BASE_URL}/tx/${encodeURIComponent(signature)}${clusterParam}`;
}

/**
 * Construye la URL de inspección de una cuenta o dirección en Solana Explorer.
 */
export function getExplorerAddressUrl(
  address: string,
  cluster: SolanaCluster = DEFAULT_SOLANA_NETWORK,
): string {
  const clusterParam =
    cluster === "mainnet-beta" ? "" : `?cluster=${encodeURIComponent(cluster)}`;
  return `${SOLANA_EXPLORER_BASE_URL}/address/${encodeURIComponent(address)}${clusterParam}`;
}

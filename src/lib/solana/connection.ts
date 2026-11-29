import { Connection, type Commitment } from "@solana/web3.js";
import { getPublicConfig } from "@/lib/config/env";

const DEFAULT_COMMITMENT: Commitment = "confirmed";

/**
 * Crea una conexión RPC hacia la red Solana configurada (Devnet por defecto).
 */
export function createSolanaConnection(
  rpcUrl = getPublicConfig().solanaRpcUrl,
  commitment: Commitment = DEFAULT_COMMITMENT,
): Connection {
  return new Connection(rpcUrl, commitment);
}

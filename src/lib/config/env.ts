import {
  DEFAULT_DEVNET_RPC_URL,
  DEFAULT_SOLANA_NETWORK,
  type SolanaCluster,
} from "./constants";

export interface RawPublicEnv {
  NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY?: string;
  NEXT_PUBLIC_SOLANA_NETWORK?: string;
  NEXT_PUBLIC_SOLANA_RPC_URL?: string;
  NEXT_PUBLIC_PROGRAM_ID?: string;
  NEXT_PUBLIC_USDC_MINT?: string;
  NEXT_PUBLIC_AUTO_PAYOUT?: string;
}

export interface ArkaPublicConfig {
  pollarPublishableKey: string | null;
  solanaNetwork: SolanaCluster;
  solanaRpcUrl: string;
  programId: string | null;
  usdcMint: string | null;
  /**
   * El contrato desplegado hoy exige la firma del beneficiario en `claim`,
   * así que una wallet embebida de Pollar no puede cobrar todavía (ver
   * docs/contrato-cobro-automatico.md). Mientras eso no exista, vincular
   * automáticamente el correo de un beneficiario a su wallet embebida deja
   * fondos reales esperando un contrato que aún no se desplegó. Por eso
   * ese vínculo automático solo se activa con esta bandera en true.
   */
  autoPayoutEnabled: boolean;
}

const VALID_CLUSTERS: readonly SolanaCluster[] = [
  "devnet",
  "testnet",
  "mainnet-beta",
];

function normalizeOptional(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : null;
}

function parseCluster(value: string | undefined): SolanaCluster {
  const normalized = value?.trim().toLowerCase();
  if (
    normalized &&
    (VALID_CLUSTERS as readonly string[]).includes(normalized)
  ) {
    return normalized as SolanaCluster;
  }
  return DEFAULT_SOLANA_NETWORK;
}

function parseRpcUrl(value: string | undefined): string {
  const normalized = normalizeOptional(value);
  if (!normalized) {
    return DEFAULT_DEVNET_RPC_URL;
  }
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return normalized;
    }
  } catch {
    // Si la URL no es válida, revertimos de forma segura al RPC público de Devnet.
  }
  return DEFAULT_DEVNET_RPC_URL;
}

/**
 * Normaliza las variables públicas NEXT_PUBLIC_* sin exponer secretos.
 */
export function parsePublicConfig(raw: RawPublicEnv): ArkaPublicConfig {
  return {
    pollarPublishableKey: normalizeOptional(
      raw.NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY,
    ),
    solanaNetwork: parseCluster(raw.NEXT_PUBLIC_SOLANA_NETWORK),
    solanaRpcUrl: parseRpcUrl(raw.NEXT_PUBLIC_SOLANA_RPC_URL),
    programId: normalizeOptional(raw.NEXT_PUBLIC_PROGRAM_ID),
    usdcMint: normalizeOptional(raw.NEXT_PUBLIC_USDC_MINT),
    autoPayoutEnabled: raw.NEXT_PUBLIC_AUTO_PAYOUT?.trim().toLowerCase() === "true",
  };
}

/**
 * Lee las variables literales NEXT_PUBLIC_* para compatibilidad con el bundler de Next.js.
 */
export function getPublicConfig(): ArkaPublicConfig {
  return parsePublicConfig({
    NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SOLANA_NETWORK: process.env.NEXT_PUBLIC_SOLANA_NETWORK,
    NEXT_PUBLIC_SOLANA_RPC_URL: process.env.NEXT_PUBLIC_SOLANA_RPC_URL,
    NEXT_PUBLIC_PROGRAM_ID: process.env.NEXT_PUBLIC_PROGRAM_ID,
    NEXT_PUBLIC_USDC_MINT: process.env.NEXT_PUBLIC_USDC_MINT,
    NEXT_PUBLIC_AUTO_PAYOUT: process.env.NEXT_PUBLIC_AUTO_PAYOUT,
  });
}

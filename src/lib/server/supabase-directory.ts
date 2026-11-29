import { validateEmail } from "@/lib/auth/email-validation";
import { parseSolanaPublicKey } from "@/lib/solana/signer";

export interface BeneficiaryDirectoryProfile {
  email: string;
  walletAddress: string;
  fullName: string | null;
  updatedAt: string;
}

interface RawSupabaseRow {
  email: string;
  wallet_address: string;
  full_name: string | null;
  updated_at: string;
}

export interface SupabaseServerConfig {
  url: string;
  serviceRoleKey: string;
}

export class DirectoryConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DirectoryConfigError";
  }
}

export class DirectoryRequestError extends Error {
  readonly status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "DirectoryRequestError";
    this.status = status;
  }
}

const TABLE_NAME = "beneficiary_profiles";

export function readSupabaseServerConfig(
  env: Record<string, string | undefined> = process.env,
): SupabaseServerConfig | null {
  const url = env.SUPABASE_URL?.trim().replace(/\/+$/, "") ?? "";
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";

  if (!url || !serviceRoleKey) {
    return null;
  }
  return { url, serviceRoleKey };
}

function mapRow(row: RawSupabaseRow): BeneficiaryDirectoryProfile {
  return {
    email: row.email,
    walletAddress: row.wallet_address,
    fullName: row.full_name ?? null,
    updatedAt: row.updated_at,
  };
}

function buildHeaders(
  config: SupabaseServerConfig,
  extra?: Record<string, string>,
): Record<string, string> {
  return {
    apikey: config.serviceRoleKey,
    Authorization: `Bearer ${config.serviceRoleKey}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

function requireConfig(
  configOverride?: SupabaseServerConfig | null,
): SupabaseServerConfig {
  const config =
    configOverride === undefined
      ? readSupabaseServerConfig()
      : configOverride;
  if (!config) {
    throw new DirectoryConfigError(
      "Falta configurar SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local.",
    );
  }
  return config;
}

/**
 * Busca la dirección Solana asociada a un correo electrónico en Supabase.
 */
export async function findProfileByEmail(
  rawEmail: string,
  options?: {
    config?: SupabaseServerConfig | null;
    fetchImpl?: typeof fetch;
  },
): Promise<BeneficiaryDirectoryProfile | null> {
  const check = validateEmail(rawEmail);
  if (!check.valid) {
    throw new DirectoryRequestError(
      check.error ?? "Correo electrónico inválido.",
      400,
    );
  }

  const config = requireConfig(options?.config);
  const fetchFn = options?.fetchImpl ?? fetch;
  const normalizedEmail = rawEmail.trim().toLowerCase();

  const endpoint = `${config.url}/rest/v1/${TABLE_NAME}?select=email,wallet_address,full_name,updated_at&email=eq.${encodeURIComponent(normalizedEmail)}&limit=1`;
  const response = await fetchFn(endpoint, {
    method: "GET",
    headers: buildHeaders(config),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new DirectoryRequestError(
      "No se pudo consultar el directorio de beneficiarios en Supabase.",
      response.status,
    );
  }

  const rows = (await response.json()) as RawSupabaseRow[];
  return rows.length > 0 ? mapRow(rows[0]) : null;
}

/**
 * Consulta perfiles para una lista de direcciones Solana (para mostrar correos en la bóveda).
 */
export async function findProfilesByWallets(
  rawWallets: readonly string[],
  options?: {
    config?: SupabaseServerConfig | null;
    fetchImpl?: typeof fetch;
  },
): Promise<BeneficiaryDirectoryProfile[]> {
  const validWallets = rawWallets
    .map((addr) => parseSolanaPublicKey(addr)?.toBase58() ?? null)
    .filter((addr): addr is string => addr !== null);

  if (validWallets.length === 0) {
    return [];
  }

  const config = requireConfig(options?.config);
  const fetchFn = options?.fetchImpl ?? fetch;
  const inClause = `(${validWallets.join(",")})`;
  const endpoint = `${config.url}/rest/v1/${TABLE_NAME}?select=email,wallet_address,full_name,updated_at&wallet_address=in.${encodeURIComponent(inClause)}`;

  const response = await fetchFn(endpoint, {
    method: "GET",
    headers: buildHeaders(config),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new DirectoryRequestError(
      "No se pudieron consultar los correos de beneficiarios en Supabase.",
      response.status,
    );
  }

  const rows = (await response.json()) as RawSupabaseRow[];
  return rows.map(mapRow);
}

/**
 * Registra o actualiza el vínculo correo electrónico <-> dirección Solana en Supabase.
 */
export async function upsertBeneficiaryProfile(
  input: {
    email: string;
    walletAddress: string;
    fullName?: string | null;
  },
  options?: {
    config?: SupabaseServerConfig | null;
    fetchImpl?: typeof fetch;
  },
): Promise<BeneficiaryDirectoryProfile> {
  const emailCheck = validateEmail(input.email);
  if (!emailCheck.valid) {
    throw new DirectoryRequestError(
      emailCheck.error ?? "Correo electrónico inválido.",
      400,
    );
  }

  const pubkey = parseSolanaPublicKey(input.walletAddress);
  if (!pubkey) {
    throw new DirectoryRequestError(
      "La dirección Solana proporcionada no es válida.",
      400,
    );
  }

  const config = requireConfig(options?.config);
  const fetchFn = options?.fetchImpl ?? fetch;
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedWallet = pubkey.toBase58();
  const trimmedName = input.fullName?.trim() || null;

  const endpoint = `${config.url}/rest/v1/${TABLE_NAME}?on_conflict=email`;
  const response = await fetchFn(endpoint, {
    method: "POST",
    headers: buildHeaders(config, {
      Prefer: "resolution=merge-duplicates,return=representation",
    }),
    body: JSON.stringify({
      email: normalizedEmail,
      wallet_address: normalizedWallet,
      full_name: trimmedName,
      updated_at: new Date().toISOString(),
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    if (/23505|duplicate|unique/i.test(text)) {
      throw new DirectoryRequestError(
        "Esta wallet Solana ya está vinculada a otro correo electrónico.",
        409,
      );
    }
    throw new DirectoryRequestError(
      "No se pudo guardar el perfil del beneficiario en Supabase.",
      response.status,
    );
  }

  const rows = (await response.json()) as RawSupabaseRow[];
  if (rows.length === 0) {
    return {
      email: normalizedEmail,
      walletAddress: normalizedWallet,
      fullName: trimmedName,
      updatedAt: new Date().toISOString(),
    };
  }
  return mapRow(rows[0]);
}

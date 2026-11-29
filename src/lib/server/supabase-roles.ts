import { validateEmail } from "@/lib/auth/email-validation";
import { parseSolanaPublicKey } from "@/lib/solana/signer";
import {
  readSupabaseServerConfig,
  type SupabaseServerConfig,
} from "./supabase-directory";

export type StoredArkaRole = "ong" | "beneficiario";
export type ArkaRoleIdentityType = "email" | "wallet";

export interface ArkaRoleRecord {
  identity: string;
  identityType: ArkaRoleIdentityType;
  role: StoredArkaRole;
  createdAt: string;
}

interface RawSupabaseRoleRow {
  identity: string;
  identity_type: ArkaRoleIdentityType;
  role: StoredArkaRole;
  created_at: string;
}

export class RoleConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RoleConfigError";
  }
}

export class RoleRequestError extends Error {
  readonly status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "RoleRequestError";
    this.status = status;
  }
}

const TABLE_NAME = "user_roles";

function mapRow(row: RawSupabaseRoleRow): ArkaRoleRecord {
  return {
    identity: row.identity,
    identityType: row.identity_type,
    role: row.role,
    createdAt: row.created_at,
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
    throw new RoleConfigError(
      "Falta configurar SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local.",
    );
  }
  return config;
}

/**
 * Normaliza y valida una identidad (correo de Pollar o dirección Solana).
 * El tipo lo decide el formato: si parece un correo válido, es "email";
 * si parece una clave pública Solana, es "wallet".
 */
export function normalizeRoleIdentity(
  rawIdentity: string,
): { identity: string; identityType: ArkaRoleIdentityType } | null {
  const trimmed = rawIdentity.trim();
  if (trimmed.length === 0) {
    return null;
  }

  const emailCheck = validateEmail(trimmed);
  if (emailCheck.valid) {
    return { identity: trimmed.toLowerCase(), identityType: "email" };
  }

  const pubkey = parseSolanaPublicKey(trimmed);
  if (pubkey) {
    return { identity: pubkey.toBase58(), identityType: "wallet" };
  }

  return null;
}

/**
 * Busca el rol guardado para una identidad (correo o wallet). Devuelve `null`
 * si esa identidad todavía no eligió un rol.
 */
export async function getRoleByIdentity(
  identity: string,
  options?: {
    config?: SupabaseServerConfig | null;
    fetchImpl?: typeof fetch;
  },
): Promise<ArkaRoleRecord | null> {
  const config = requireConfig(options?.config);
  const fetchFn = options?.fetchImpl ?? fetch;

  const endpoint = `${config.url}/rest/v1/${TABLE_NAME}?select=identity,identity_type,role,created_at&identity=eq.${encodeURIComponent(identity)}&limit=1`;
  const response = await fetchFn(endpoint, {
    method: "GET",
    headers: buildHeaders(config),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new RoleRequestError(
      "No se pudo consultar tu rol en Supabase.",
      response.status,
    );
  }

  const rows = (await response.json()) as RawSupabaseRoleRow[];
  return rows.length > 0 ? mapRow(rows[0]) : null;
}

/**
 * Guarda el rol elegido para una identidad, una sola vez: si ya existe un
 * rol para esa identidad, el conflicto se ignora a nivel de base de datos
 * (operación atómica, sin condición de carrera) y se devuelve el rol ya
 * guardado en vez de sobrescribirlo. Cambiar un rol ya elegido requiere una
 * acción administrativa aparte, que todavía no existe en esta app.
 */
export async function setRoleForIdentity(
  input: {
    identity: string;
    identityType: ArkaRoleIdentityType;
    role: StoredArkaRole;
  },
  options?: {
    config?: SupabaseServerConfig | null;
    fetchImpl?: typeof fetch;
  },
): Promise<ArkaRoleRecord> {
  const config = requireConfig(options?.config);
  const fetchFn = options?.fetchImpl ?? fetch;

  const endpoint = `${config.url}/rest/v1/${TABLE_NAME}?on_conflict=identity`;
  const response = await fetchFn(endpoint, {
    method: "POST",
    headers: buildHeaders(config, {
      Prefer: "resolution=ignore-duplicates,return=representation",
    }),
    body: JSON.stringify({
      identity: input.identity,
      identity_type: input.identityType,
      role: input.role,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new RoleRequestError(
      "No se pudo guardar tu rol en Supabase.",
      response.status,
    );
  }

  const rows = (await response.json()) as RawSupabaseRoleRow[];
  if (rows.length > 0) {
    return mapRow(rows[0]);
  }

  // El conflicto se ignoró: esa identidad ya tenía un rol. Lo recuperamos.
  const existing = await getRoleByIdentity(input.identity, options);
  if (!existing) {
    throw new RoleRequestError(
      "No se pudo confirmar tu rol después de guardarlo.",
      500,
    );
  }
  return existing;
}

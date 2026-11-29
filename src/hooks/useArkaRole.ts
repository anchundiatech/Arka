"use client";

import { useCallback, useMemo } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { getPublicConfig } from "@/lib/config/env";
import { parseSolanaPublicKey } from "@/lib/solana/signer";
import { useArkaAuth } from "./useArkaAuth";
import { useArkaSigner } from "./useArkaSigner";
import { useAsyncResource } from "./useAsyncResource";

export type ArkaRole = "admin" | "ong" | "beneficiario";
type StoredArkaRole = "ong" | "beneficiario";

export interface UseArkaRoleResult {
  role: ArkaRole | null;
  loading: boolean;
  error: string | null;
  needsOnboarding: boolean;
  isAdmin: boolean;
  orgAuthorized: boolean | null;
  chooseRole: (role: "ong" | "beneficiario") => Promise<void>;
}

interface RoleSnapshot {
  storedRole: StoredArkaRole | null;
  isAdmin: boolean;
  orgAuthorized: boolean | null;
  /** Identidad + dirección con la que se resolvió este snapshot (ver `loading`). */
  resolvedFor: string;
}

const EMPTY_SNAPSHOT: RoleSnapshot = {
  storedRole: null,
  isAdmin: false,
  orgAuthorized: null,
  resolvedFor: "",
};

function roleQueryKey(identity: string | null, address: string | null): string {
  return identity ? `${identity}|${address ?? ""}` : "";
}

/**
 * Resuelve el rol de la sesión actual. "admin" nunca se guarda: se deduce
 * siempre comparando la cuenta firmante contra `GlobalConfig.admin` en el
 * contrato. "ong"/"beneficiario" se eligen una sola vez al registrarse y se
 * guardan en Supabase (`/api/roles`), por correo si hay sesión de Pollar o
 * por dirección si la sesión es solo con billetera. "ong" no otorga ningún
 * permiso por sí mismo: crear bóvedas sigue dependiendo de `orgAuthorized`
 * (la Organization del contrato), que solo el administrador puede activar.
 */
export function useArkaRole(): UseArkaRoleResult {
  const { connection } = useConnection();
  const { isAuthenticated, email } = useArkaAuth();
  const { address } = useArkaSigner();

  const identity = email ?? address ?? null;
  const hasSession = isAuthenticated || Boolean(address);

  const publicConfig = useMemo(() => getPublicConfig(), []);
  const programPubkey = useMemo(
    () =>
      publicConfig.programId
        ? parseSolanaPublicKey(publicConfig.programId)
        : null,
    [publicConfig.programId],
  );

  const fetchStoredRole = useCallback(
    async (targetIdentity: string): Promise<StoredArkaRole | null> => {
      const response = await fetch(
        `/api/roles?identity=${encodeURIComponent(targetIdentity)}`,
        { cache: "no-store" },
      );
      const payload = (await response.json().catch(() => ({}))) as {
        role?: StoredArkaRole | null;
        error?: string;
      };
      if (!response.ok) {
        // Un error real (p. ej. 500 de Supabase) no es lo mismo que "sin rol
        // todavía": si lo tratáramos como null, la persona terminaría en
        // /bienvenida aunque ya tuviera un rol guardado.
        throw new Error(payload.error ?? "No se pudo consultar tu rol.");
      }
      return payload.role ?? null;
    },
    [],
  );

  const fetcher = useCallback(async (): Promise<RoleSnapshot> => {
    if (!identity) {
      return EMPTY_SNAPSHOT;
    }

    // Import dinámico a propósito: `program.ts` carga `@coral-xyz/anchor`,
    // cuyo build ESM rompe el renderizado en el servidor ("exports is not
    // defined") si queda en el grafo de import estático de un componente
    // que se renderiza en cada página (como Navbar, vía este hook). Al
    // importarlo aquí dentro, solo se evalúa cuando el efecto corre en el
    // navegador, nunca durante el SSR.
    const { fetchGlobalConfig, fetchOrganization } = await import(
      "@/lib/solana/program"
    );

    const [globalConfig, storedRole] = await Promise.all([
      programPubkey
        ? fetchGlobalConfig(connection, programPubkey)
        : Promise.resolve(null),
      fetchStoredRole(identity),
    ]);

    const isAdmin = Boolean(
      address && globalConfig && globalConfig.admin.toBase58() === address,
    );

    let orgAuthorized: boolean | null = null;
    if (!isAdmin && storedRole === "ong" && programPubkey && address) {
      const parsedAddress = parseSolanaPublicKey(address);
      if (parsedAddress) {
        const organization = await fetchOrganization(
          connection,
          programPubkey,
          parsedAddress,
        );
        orgAuthorized = Boolean(organization?.active);
      }
    }

    return { storedRole, isAdmin, orgAuthorized, resolvedFor: roleQueryKey(identity, address) };
  }, [address, connection, fetchStoredRole, identity, programPubkey]);

  const {
    data,
    loading: fetchInProgress,
    error,
    refresh,
  } = useAsyncResource<RoleSnapshot>(
    EMPTY_SNAPSHOT,
    Boolean(identity),
    fetcher,
    "No se pudo cargar tu perfil.",
  );

  // `useAsyncResource` arranca con loading=false y recién marca loading=true
  // dentro de un efecto diferido: en el primer render, con identidad ya
  // disponible pero datos todavía en EMPTY_SNAPSHOT, data.storedRole es null
  // y pondría needsOnboarding=true un instante antes de saber el rol real.
  // Por eso loading se expone como "verdadero hasta que el snapshot
  // corresponda a ESTA identidad/dirección", no solo por el flag interno.
  // También cubre el instante en que ya hay sesión (isAuthenticated) pero
  // `email` todavía no se pobló en el contexto de Pollar y no hay dirección:
  // ahí identity es null y, sin este caso, needsOnboarding se vería
  // verdadero por error justo al terminar el login.
  const currentQueryKey = roleQueryKey(identity, address);
  const loading =
    (hasSession && !identity) ||
    (Boolean(identity) && (fetchInProgress || data.resolvedFor !== currentQueryKey));

  const role: ArkaRole | null = data.isAdmin ? "admin" : data.storedRole;
  const needsOnboarding =
    hasSession && !loading && !data.isAdmin && data.storedRole === null;

  const chooseRole = useCallback(
    async (nextRole: StoredArkaRole): Promise<void> => {
      if (!identity) {
        throw new Error("Inicia sesión antes de elegir un rol.");
      }
      const response = await fetch("/api/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identity, role: nextRole }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        role?: StoredArkaRole;
        error?: string;
      };
      // Siempre refresca: aun en conflicto (409) la base ya tiene un rol real
      // para esta identidad, y conviene que el hook lo refleje de inmediato.
      await refresh();
      if (!response.ok) {
        throw new Error(payload.error ?? "No se pudo guardar tu rol.");
      }
    },
    [identity, refresh],
  );

  return {
    role,
    loading,
    error,
    needsOnboarding,
    isAdmin: data.isAdmin,
    orgAuthorized: data.orgAuthorized,
    chooseRole,
  };
}

"use client";

import { useCallback } from "react";

export interface BeneficiaryProfileDTO {
  email: string;
  walletAddress: string;
  fullName: string | null;
  updatedAt: string;
}

interface DirectoryApiError {
  error?: string;
}

export async function resolveBeneficiaryByEmail(
  email: string,
): Promise<BeneficiaryProfileDTO> {
  const response = await fetch(
    `/api/beneficiaries?email=${encodeURIComponent(email.trim().toLowerCase())}`,
    { method: "GET", cache: "no-store" },
  );
  const payload = (await response.json()) as {
    profile?: BeneficiaryProfileDTO;
  } & DirectoryApiError;

  if (!response.ok || !payload.profile) {
    throw new Error(
      payload.error ?? "No se pudo resolver el correo del beneficiario.",
    );
  }
  return payload.profile;
}

export async function fetchDirectoryProfilesByWallets(
  wallets: readonly string[],
): Promise<BeneficiaryProfileDTO[]> {
  if (wallets.length === 0) {
    return [];
  }
  const response = await fetch(
    `/api/beneficiaries?wallets=${encodeURIComponent(wallets.join(","))}`,
    { method: "GET", cache: "no-store" },
  );
  if (!response.ok) {
    return [];
  }
  const payload = (await response.json()) as {
    profiles?: BeneficiaryProfileDTO[];
  };
  return payload.profiles ?? [];
}

export async function linkBeneficiaryEmailProfile(input: {
  email: string;
  walletAddress: string;
  fullName?: string;
}): Promise<BeneficiaryProfileDTO> {
  const response = await fetch("/api/beneficiaries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const payload = (await response.json()) as {
    profile?: BeneficiaryProfileDTO;
  } & DirectoryApiError;

  if (!response.ok || !payload.profile) {
    throw new Error(
      payload.error ?? "No se pudo vincular tu correo con esta cuenta.",
    );
  }
  return payload.profile;
}

/**
 * Hook para resolver y vincular perfiles correo <-> dirección Solana mediante Supabase.
 */
export function useBeneficiaryDirectory() {
  const resolveEmail = useCallback(
    (email: string) => resolveBeneficiaryByEmail(email),
    [],
  );

  const lookupWallets = useCallback(
    (wallets: readonly string[]) => fetchDirectoryProfilesByWallets(wallets),
    [],
  );

  const linkProfile = useCallback(
    (input: { email: string; walletAddress: string; fullName?: string }) =>
      linkBeneficiaryEmailProfile(input),
    [],
  );

  return {
    resolveEmail,
    lookupWallets,
    linkProfile,
  };
}

import type { ArkaRole } from "@/hooks/useArkaRole";

/** Pantalla de inicio de cada rol después de iniciar sesión. */
export const HOME_BY_ROLE: Record<ArkaRole, string> = {
  admin: "/admin",
  ong: "/org",
  beneficiario: "/beneficiario",
};

export const ROLE_LABEL: Record<ArkaRole, string> = {
  admin: "Administrador",
  ong: "Organización",
  beneficiario: "Beneficiario",
};

export const ONBOARDING_PATH = "/bienvenida";

/** Destino tras el login según el rol (o la bienvenida si aún no eligió). */
export function homeForRole(
  role: ArkaRole | null,
  needsOnboarding: boolean,
): string {
  if (needsOnboarding || !role) return ONBOARDING_PATH;
  return HOME_BY_ROLE[role];
}

"use client";

import { useEffect, useRef } from "react";
import { getPublicConfig } from "@/lib/config/env";
import { useArkaAuth } from "./useArkaAuth";
import { useArkaRole } from "./useArkaRole";
import { useBeneficiaryDirectory } from "./useBeneficiaryDirectory";

/**
 * Vincula, una sola vez por sesión, el correo de un beneficiario a la wallet
 * embebida que Pollar le creó al iniciar sesión — así una organización puede
 * registrarlo como beneficiario escribiendo solo su correo (`AddBeneficiaryForm`,
 * modo "Por correo electrónico"), sin que el agricultor tenga que manejar
 * ninguna dirección. Nunca sobrescribe un vínculo que ya exista: si la
 * persona ya vinculó a mano una wallet externa (p. ej. para poder cobrar con
 * el contrato actual), ese vínculo se respeta.
 *
 * Gateado por `NEXT_PUBLIC_AUTO_PAYOUT`: el contrato desplegado hoy exige la
 * firma del beneficiario en `claim`, así que una wallet embebida no puede
 * cobrar todavía (ver docs/contrato-cobro-automatico.md). Vincularla de
 * todos modos no rompe nada, pero deja esos fondos esperando un contrato
 * nuevo, así que solo debe activarse cuando ese flujo esté soportado.
 */
export function useAutoLinkBeneficiaryWallet(): void {
  const { email, pollarEmbeddedAddress } = useArkaAuth();
  const { role } = useArkaRole();
  const { resolveEmail, linkProfile } = useBeneficiaryDirectory();
  const attemptedForEmailRef = useRef<string | null>(null);

  useEffect(() => {
    const { autoPayoutEnabled } = getPublicConfig();
    if (
      !autoPayoutEnabled ||
      role !== "beneficiario" ||
      !email ||
      !pollarEmbeddedAddress ||
      attemptedForEmailRef.current === email
    ) {
      return;
    }
    attemptedForEmailRef.current = email;

    let cancelled = false;
    void (async () => {
      try {
        await resolveEmail(email);
        // Ya existe un perfil para este correo: no lo tocamos.
      } catch {
        if (cancelled) {
          return;
        }
        try {
          await linkProfile({ email, walletAddress: pollarEmbeddedAddress });
        } catch {
          // No crítico: la organización puede vincularlo a mano después.
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [email, linkProfile, pollarEmbeddedAddress, resolveEmail, role]);
}

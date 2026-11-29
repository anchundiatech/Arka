"use client";

import { useAutoLinkBeneficiaryWallet } from "@/hooks/useAutoLinkBeneficiaryWallet";

/**
 * Componente invisible: dispara `useAutoLinkBeneficiaryWallet` dentro del
 * árbol que ya tiene el `ArkaAuthContext` real (a diferencia de montarlo en
 * `PollarAuthBridge`, que todavía está construyendo ese valor).
 */
export function AutoLinkBeneficiaryWallet() {
  useAutoLinkBeneficiaryWallet();
  return null;
}

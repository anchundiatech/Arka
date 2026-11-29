"use client";

import { useClaim, type UseClaimResult } from "./useClaim";

export type {
  BeneficiaryClaimItem,
  UseClaimResult as UseBeneficiaryClaimsResult,
} from "./useClaim";

export function useBeneficiaryClaims(): UseClaimResult {
  return useClaim();
}

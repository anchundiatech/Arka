"use client";

import { useCallback, useMemo } from "react";
import { useAsyncResource } from "@/hooks/useAsyncResource";
import {
  useBeneficiaryDirectory,
  type BeneficiaryProfileDTO,
} from "@/hooks/useBeneficiaryDirectory";
import { useVault } from "@/hooks/useVault";
import { getPublicConfig } from "@/lib/config/env";
import { VaultDetailView } from "./VaultDetailView";

const EMPTY_PROFILES: BeneficiaryProfileDTO[] = [];

export function VaultDetailClient({ vaultAddress }: { vaultAddress: string }) {
  const vault = useVault(vaultAddress);
  const { solanaNetwork } = getPublicConfig();
  const { lookupWallets } = useBeneficiaryDirectory();

  const beneficiaryWallets = useMemo(
    () => vault.beneficiaries.map((item) => item.wallet.toBase58()),
    [vault.beneficiaries],
  );

  const fetchProfiles = useCallback(
    () => lookupWallets(beneficiaryWallets),
    [beneficiaryWallets, lookupWallets],
  );

  const { data: directoryProfiles } = useAsyncResource<BeneficiaryProfileDTO[]>(
    EMPTY_PROFILES,
    beneficiaryWallets.length > 0,
    fetchProfiles,
    "",
  );

  const profilesByWallet = useMemo(
    () =>
      new Map(
        directoryProfiles.map((profile) => [profile.walletAddress, profile]),
      ),
    [directoryProfiles],
  );

  return (
    <VaultDetailView
      {...vault}
      solanaNetwork={solanaNetwork}
      profilesByWallet={profilesByWallet}
    />
  );
}

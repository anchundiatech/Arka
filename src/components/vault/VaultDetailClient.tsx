"use client";

import { useParams } from "next/navigation";
import { VaultDetailView } from "./VaultDetailView";

export function VaultDetailClient() {
  const params = useParams<{ address?: string }>();
  const address = typeof params.address === "string" ? params.address : "";
  return <VaultDetailView vaultAddress={address} />;
}

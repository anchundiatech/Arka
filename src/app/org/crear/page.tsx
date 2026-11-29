"use client";

import Link from "next/link";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { RoleGate } from "@/components/auth/RoleGate";
import { Navbar } from "@/components/ui/Navbar";
import { CreateVaultForm } from "@/components/vault/CreateVaultForm";
import { useCreateVault } from "@/hooks/useCreateVault";

export default function CreateOrganizationVaultPage() {
  const {
    configured,
    connected,
    organization,
    organizationError,
    checkingOrganization,
    txState,
    createdVaultAddress,
    submitCreateVault,
  } = useCreateVault();

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <AuthGuard>
        <RoleGate allow={["ong", "admin"]}>
          <main
            id="main"
            className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-12"
          >
            <section className="border-b border-base-300 pb-6">
              <p className="eyebrow">Nueva bóveda</p>
              <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
                Crea un fondo de emergencia
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-base-content/70">
                Elige la zona que quieres proteger y cuánta lluvia se considera
                una emergencia. Después podrás aportar fondos y registrar a las
                familias beneficiarias.
              </p>
              <Link
                href="/org"
                className="mt-4 inline-block font-semibold text-primary underline decoration-base-300 underline-offset-4"
              >
                ← Volver a mis bóvedas
              </Link>
            </section>

            <CreateVaultForm
              configured={configured}
              connected={connected}
              organizationError={organizationError}
              checkingOrganization={checkingOrganization}
              organizationActive={Boolean(organization?.active)}
              txState={txState}
              createdVaultAddress={createdVaultAddress}
              onSubmit={submitCreateVault}
            />
          </main>
        </RoleGate>
      </AuthGuard>
    </div>
  );
}

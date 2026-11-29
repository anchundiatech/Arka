"use client";

import Link from "next/link";
import { useMemo } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { RoleGate } from "@/components/auth/RoleGate";
import { DevnetSignerCard } from "@/components/solana/DevnetSignerCard";
import { Navbar } from "@/components/ui/Navbar";
import { VaultCard } from "@/components/vault/VaultCard";
import { VaultLookupForm } from "@/components/vault/VaultLookupForm";
import { useArkaAuth } from "@/hooks/useArkaAuth";
import { useArkaSigner } from "@/hooks/useArkaSigner";
import { useVaults } from "@/hooks/useVaults";
import { formatBaseUnitsToUsdc } from "@/lib/solana/amounts";
import { shortenAddress } from "@/lib/solana/signer";
import { readVaultAlias } from "@/lib/solana/vault-aliases";

export default function OrganizationPage() {
  const { isAuthenticated, email, verified } = useArkaAuth();
  const { address } = useArkaSigner();
  const {
    configured,
    configError,
    loading,
    error,
    vaults,
    totalReservedBaseUnits,
    organization,
    usdcBalanceBaseUnits,
    refresh,
  } = useVaults();

  const triggeredCount = vaults.filter(
    (item) => item.vault.status === "triggered",
  ).length;

  const aliases = useMemo(
    () =>
      new Map(
        vaults.map((item) => [
          item.vault.address.toBase58(),
          readVaultAlias(item.vault.address.toBase58()),
        ]),
      ),
    [vaults],
  );

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <AuthGuard>
        <RoleGate allow={["ong", "admin"]}>
          <main
            id="main"
            className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6 sm:py-12"
          >
            <section className="border-b border-base-300 pb-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="eyebrow">Panel de tu organización</p>
                  <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
                    Tus fondos de emergencia
                  </h1>
                  <p className="mt-2 text-sm text-base-content/70">
                    Sesión iniciada como{" "}
                    <strong className="font-semibold">
                      {isAuthenticated
                        ? (email ?? "usuario autenticado")
                        : address
                          ? `billetera ${shortenAddress(address)}`
                          : "invitado"}
                    </strong>{" "}
                    {isAuthenticated
                      ? verified === true
                        ? "· correo verificado"
                        : verified === false
                          ? "· correo sin verificar"
                          : "· verificando..."
                      : ""}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void refresh()}
                    disabled={loading || !address}
                    className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
                  >
                    {loading ? "Actualizando..." : "Actualizar"}
                  </button>
                  <Link
                    href="/org/crear"
                    className="btn btn-primary min-h-11 px-5 text-sm font-semibold"
                  >
                    Crear bóveda
                  </Link>
                </div>
              </div>

              <dl className="mt-6 grid gap-px border border-base-300 bg-base-300 sm:grid-cols-2 lg:grid-cols-4">
                <div className="bg-base-100 p-4">
                  <dt className="eyebrow">Total en bóvedas</dt>
                  <dd className="tabular mt-2 font-display text-2xl font-semibold">
                    <span className="mr-1 text-base font-normal text-base-content/65">
                      US$
                    </span>
                    {formatBaseUnitsToUsdc(totalReservedBaseUnits)}
                  </dd>
                </div>
                <div className="bg-base-100 p-4">
                  <dt className="eyebrow">Bóvedas</dt>
                  <dd className="tabular mt-2 font-display text-2xl font-semibold">
                    {vaults.length}
                    <span className="ml-1 text-sm font-normal text-base-content/65">
                      ({triggeredCount} en emergencia)
                    </span>
                  </dd>
                </div>
                <div className="bg-base-100 p-4">
                  <dt className="eyebrow">Saldo disponible</dt>
                  <dd className="tabular mt-2 font-display text-2xl font-semibold">
                    {usdcBalanceBaseUnits !== null && (
                      <span className="mr-1 text-base font-normal text-base-content/65">
                        US$
                      </span>
                    )}
                    {usdcBalanceBaseUnits !== null
                      ? formatBaseUnitsToUsdc(usdcBalanceBaseUnits)
                      : "—"}
                  </dd>
                </div>
                <div className="bg-base-100 p-4">
                  <dt className="eyebrow">Estado de la cuenta</dt>
                  <dd className="mt-2 text-sm font-semibold">
                    {!address
                      ? "Falta conectar tu billetera"
                      : organization?.active
                        ? "Lista para crear bóvedas"
                        : "Pendiente de autorización"}
                  </dd>
                </div>
              </dl>
            </section>

            <DevnetSignerCard />

            <VaultLookupForm />

            {!configured && configError && (
              <div role="alert" className="alert alert-soft alert-warning">
                <span>{configError}</span>
              </div>
            )}

            {error && (
              <div role="alert" className="alert alert-soft alert-error">
                <span>{error}</span>
              </div>
            )}

            <section
              aria-labelledby="vaults-list-heading"
              className="space-y-4"
            >
              <div className="flex items-baseline justify-between gap-4 border-b border-base-300 pb-2">
                <h2
                  id="vaults-list-heading"
                  className="font-display text-2xl font-semibold"
                >
                  Mis bóvedas
                </h2>
                <span className="font-mono text-xs text-base-content/60">
                  {vaults.length} {vaults.length === 1 ? "bóveda" : "bóvedas"}
                </span>
              </div>

              {!address ? (
                <div className="rounded-box border border-base-300 bg-base-100 p-6 text-sm text-base-content/70">
                  Conecta tu billetera digital en la tarjeta de arriba para ver
                  tus bóvedas, aportar fondos y administrar a tus beneficiarios.
                  Tu correo te identifica; la billetera confirma cada movimiento
                  de dinero.
                </div>
              ) : loading ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex min-h-32 items-center justify-center gap-3 rounded-box border border-base-300 bg-base-100 p-6"
                >
                  <span
                    className="loading loading-spinner loading-md text-primary"
                    aria-hidden="true"
                  />
                  <span className="text-sm text-base-content/70">
                    Cargando tus bóvedas...
                  </span>
                </div>
              ) : vaults.length === 0 ? (
                <div className="rounded-box border border-base-300 bg-base-100 p-6 text-sm text-base-content/70">
                  <p className="font-semibold text-base-content">
                    Aún no tienes bóvedas.
                  </p>
                  <p className="mt-1">
                    Crea tu primer fondo de emergencia en menos de un minuto.
                  </p>
                  <Link
                    href="/org/crear"
                    className="btn btn-primary mt-4 min-h-11 px-5 text-sm font-semibold"
                  >
                    Crear primera bóveda
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {vaults.map((item) => (
                    <VaultCard
                      key={item.vault.address.toBase58()}
                      item={item}
                      alias={aliases.get(item.vault.address.toBase58())}
                    />
                  ))}
                </div>
              )}
            </section>
          </main>
        </RoleGate>
      </AuthGuard>
    </div>
  );
}

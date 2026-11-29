"use client";

import Link from "next/link";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DevnetSignerCard } from "@/components/solana/DevnetSignerCard";
import { Navbar } from "@/components/ui/Navbar";
import { VaultCard } from "@/components/vault/VaultCard";
import { VaultLookupForm } from "@/components/vault/VaultLookupForm";
import { useArkaAuth } from "@/hooks/useArkaAuth";
import { useDevnetSigner } from "@/hooks/useDevnetSigner";
import { useVaults } from "@/hooks/useVaults";
import { formatBaseUnitsToUsdc } from "@/lib/solana/amounts";
import { shortenAddress } from "@/lib/solana/signer";

export default function DashboardPage() {
  const { isAuthenticated, email, verified } = useArkaAuth();
  const { connected, address } = useDevnetSigner();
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

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <AuthGuard>
        <main
          id="main"
          className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6 sm:py-12"
        >
          <section className="border-b border-base-300 pb-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Panel de operaciones · Devnet</p>
                <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
                  Bóvedas de resguardo
                </h1>
                <p className="mt-2 text-sm text-base-content/70">
                  Sesión:{" "}
                  <strong className="font-semibold">
                    {isAuthenticated
                      ? (email ?? "usuario autenticado")
                      : address
                        ? `Wallet Solana (${shortenAddress(address)})`
                        : "wallet conectada"}
                  </strong>{" "}
                  {isAuthenticated
                    ? verified === true
                      ? "(verificada)"
                      : verified === false
                        ? "(sin verificar)"
                        : "(verificando...)"
                    : "(conectada en Devnet)"}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void refresh()}
                  disabled={loading || !connected}
                  title={
                    connected
                      ? "Volver a consultar las bóvedas en Devnet"
                      : "Conecta una cuenta Solana para poder actualizar"
                  }
                  className="btn btn-outline min-h-11 border-base-300 px-4 text-sm"
                >
                  {loading ? "Actualizando..." : "Actualizar"}
                </button>
                <Link
                  href="/dashboard/vault/create"
                  className="btn btn-primary min-h-11 px-5 text-sm font-semibold"
                >
                  Crear bóveda
                </Link>
              </div>
            </div>

            <dl className="mt-6 grid gap-px border border-base-300 bg-base-300 sm:grid-cols-2 lg:grid-cols-4">
              <div className="bg-base-100 p-4">
                <dt className="eyebrow">Total reservado</dt>
                <dd className="tabular mt-2 font-display text-2xl font-semibold">
                  {formatBaseUnitsToUsdc(totalReservedBaseUnits)}
                  <span className="ml-1 font-mono text-xs">USDC</span>
                </dd>
              </div>
              <div className="bg-base-100 p-4">
                <dt className="eyebrow">Bóvedas</dt>
                <dd className="tabular mt-2 font-display text-2xl font-semibold">
                  {vaults.length}
                  <span className="ml-1 text-sm font-normal text-base-content/65">
                    ({triggeredCount} activadas)
                  </span>
                </dd>
              </div>
              <div className="bg-base-100 p-4">
                <dt className="eyebrow">Saldo USDC</dt>
                <dd className="tabular mt-2 font-display text-2xl font-semibold">
                  {usdcBalanceBaseUnits !== null
                    ? formatBaseUnitsToUsdc(usdcBalanceBaseUnits)
                    : "—"}
                  {usdcBalanceBaseUnits !== null && (
                    <span className="ml-1 font-mono text-xs">USDC</span>
                  )}
                </dd>
              </div>
              <div className="bg-base-100 p-4">
                <dt className="eyebrow">Organización</dt>
                <dd className="mt-2 text-sm font-semibold">
                  {!connected
                    ? "Cuenta sin conectar"
                    : organization?.active
                      ? "Autorizada para crear"
                      : "Sin autorización"}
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

          <section aria-labelledby="vaults-list-heading" className="space-y-4">
            <div className="flex items-baseline justify-between gap-4 border-b border-base-300 pb-2">
              <h2
                id="vaults-list-heading"
                className="font-display text-2xl font-semibold"
              >
                Mis bóvedas
              </h2>
              <span className="font-mono text-xs text-base-content/60">
                {vaults.length} registros
              </span>
            </div>

            {!connected ? (
              <div className="rounded-box border border-base-300 bg-base-100 p-6 text-sm text-base-content/70">
                Conecta tu cuenta firmante para consultar tus bóvedas,
                depositar USDC y administrar beneficiarios.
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
                  Cargando bóvedas desde Solana Devnet...
                </span>
              </div>
            ) : vaults.length === 0 ? (
              <div className="rounded-box border border-base-300 bg-base-100 p-6 text-sm text-base-content/70">
                <p>No tienes bóvedas creadas con esta cuenta todavía.</p>
                <Link
                  href="/dashboard/vault/create"
                  className="btn btn-primary mt-4 min-h-11 px-5 text-sm font-semibold"
                >
                  Crear primera bóveda
                </Link>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {vaults.map((item) => (
                  <VaultCard key={item.vault.address.toBase58()} item={item} />
                ))}
              </div>
            )}
          </section>
        </main>
      </AuthGuard>
    </div>
  );
}

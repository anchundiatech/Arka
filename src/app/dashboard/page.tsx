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

export default function DashboardPage() {
  const { email, verified } = useArkaAuth();
  const { connected } = useDevnetSigner();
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
    <div className="flex min-h-screen flex-col bg-base-200">
      <Navbar />
      <AuthGuard>
        <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6">
          <section className="rounded-xl border border-base-300 bg-base-100 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-base-content">
                  Panel de bóvedas ARKA
                </h1>
                <p className="mt-1 text-sm text-slate-700">
                  Sesión:{" "}
                  <strong className="font-semibold text-base-content">
                    {email ?? "usuario autenticado"}
                  </strong>
                  {verified ? " (verificada)" : " (verificando...)"}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void refresh()}
                  disabled={loading || !connected}
                  className="btn btn-outline min-h-11 border-base-300 px-4 text-sm text-base-content"
                >
                  Actualizar
                </button>
                <Link
                  href="/dashboard/vault/create"
                  className="btn btn-primary min-h-11 px-5 text-sm font-semibold"
                >
                  Crear bóveda
                </Link>
              </div>
            </div>

            <dl className="mt-5 grid gap-4 border-t border-base-300 pt-5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">
                  Total reservado en bóvedas
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold text-base-content">
                  {formatBaseUnitsToUsdc(totalReservedBaseUnits)} USDC
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">
                  Bóvedas activas / activadas
                </dt>
                <dd className="mt-1 text-lg font-semibold text-base-content">
                  {vaults.length} ({triggeredCount} activadas)
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">
                  Saldo USDC disponible
                </dt>
                <dd className="mt-1 font-mono text-base font-semibold text-base-content">
                  {usdcBalanceBaseUnits !== null
                    ? `${formatBaseUnitsToUsdc(usdcBalanceBaseUnits)} USDC`
                    : "Conecta cuenta"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">
                  Estado de organización
                </dt>
                <dd className="mt-1 text-sm font-medium text-base-content">
                  {!connected
                    ? "Cuenta sin conectar"
                    : organization?.active
                      ? "Autorizada para crear"
                      : "Sin autorización de organización"}
                </dd>
              </div>
            </dl>
          </section>

          <DevnetSignerCard />

          <VaultLookupForm />

          {!configured && configError && (
            <div
              role="alert"
              className="rounded-xl border border-warning bg-base-100 p-5 text-sm text-warning"
            >
              {configError}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-error bg-red-50 p-4 text-sm text-error"
            >
              {error}
            </div>
          )}

          <section aria-labelledby="vaults-list-heading" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2
                id="vaults-list-heading"
                className="text-xl font-semibold text-base-content"
              >
                Mis bóvedas
              </h2>
            </div>

            {!connected ? (
              <div className="rounded-xl border border-base-300 bg-base-100 p-6 text-sm text-slate-700">
                Conecta tu cuenta firmante arriba para consultar tus bóvedas,
                depositar USDC y administrar beneficiarios.
              </div>
            ) : loading ? (
              <div className="flex min-h-32 items-center justify-center rounded-xl border border-base-300 bg-base-100 p-6">
                <span
                  className="loading loading-spinner loading-md text-primary"
                  aria-hidden="true"
                />
                <span className="ml-3 text-sm text-slate-700">
                  Cargando bóvedas desde Solana Devnet...
                </span>
              </div>
            ) : vaults.length === 0 ? (
              <div className="rounded-xl border border-base-300 bg-base-100 p-6 text-sm text-slate-700">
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

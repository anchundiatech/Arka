"use client";

import { useState, type FormEvent } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { RoleGate } from "@/components/auth/RoleGate";
import { Navbar } from "@/components/ui/Navbar";
import { TxFeedbackBanner } from "@/components/ui/TxFeedbackBanner";
import { useAdminOrganizations } from "@/hooks/useAdminOrganizations";
import { parseSolanaPublicKey, shortenAddress } from "@/lib/solana/signer";
import type { ArkaOrganizationAccount } from "@/lib/solana/idl";

/**
 * Herramienta para quien administra el programa ARKA en Devnet (`GlobalConfig.admin`):
 * autoriza o revoca la cuenta de una organización para que pueda crear bóvedas
 * (`registerOrganization` / `revokeOrganization` del IDL). No es una pantalla
 * pensada para beneficiarios ni para organizaciones comunes.
 */
export default function AdminPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <AuthGuard>
        <RoleGate allow={["admin"]}>
          <main
            id="main"
            className="mx-auto w-full max-w-2xl flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-12"
          >
            <section className="border-b border-base-300 pb-6">
              <p className="eyebrow">Administración del programa</p>
              <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
                Autorizar organizaciones
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-base-content/70">
                Solo la cuenta administradora configurada en Devnet puede
                autorizar una dirección para crear bóvedas. Si no eres esa
                cuenta, la transacción será rechazada por el programa.
              </p>
            </section>

            <AdminOrganizationsPanel />
          </main>
        </RoleGate>
      </AuthGuard>
    </div>
  );
}

function AdminOrganizationsPanel() {
  const {
    configured,
    connected,
    signerAddress,
    adminAddress,
    isAdmin,
    loadingConfig,
    configError,
    txState,
    lookupOrganization,
    submitRegister,
    submitRevoke,
    resetTx,
  } = useAdminOrganizations();

  const [orgInput, setOrgInput] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [lookedUp, setLookedUp] = useState<{
    address: string;
    organization: ArkaOrganizationAccount | null;
  } | null>(null);
  const [checkingOrg, setCheckingOrg] = useState(false);

  if (!configured) {
    return (
      <div role="alert" className="alert alert-soft alert-warning">
        <span>Falta configurar NEXT_PUBLIC_PROGRAM_ID en .env.local.</span>
      </div>
    );
  }

  if (!connected) {
    return (
      <div className="rounded-box border border-base-300 bg-base-100 p-6 text-sm text-base-content/70">
        Inicia sesión con la cuenta administradora para continuar.
      </div>
    );
  }

  const handleCheck = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    resetTx();
    const trimmed = orgInput.trim();
    if (!parseSolanaPublicKey(trimmed)) {
      setFormError("Ingresa una dirección Solana válida.");
      return;
    }
    setCheckingOrg(true);
    try {
      const organization = await lookupOrganization(trimmed);
      setLookedUp({ address: trimmed, organization });
    } catch {
      setFormError("No se pudo consultar esa dirección en Devnet.");
    } finally {
      setCheckingOrg(false);
    }
  };

  const handleRegister = async () => {
    if (!lookedUp) return;
    const ok = await submitRegister(lookedUp.address);
    if (ok) {
      const organization = await lookupOrganization(lookedUp.address);
      setLookedUp({ address: lookedUp.address, organization });
    }
  };

  const handleRevoke = async () => {
    if (!lookedUp) return;
    const ok = await submitRevoke(lookedUp.address);
    if (ok) {
      const organization = await lookupOrganization(lookedUp.address);
      setLookedUp({ address: lookedUp.address, organization });
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6">
        <p className="eyebrow">Cuenta administradora (GlobalConfig.admin)</p>
        <div className="mt-2 text-sm">
          {loadingConfig ? (
            <span className="text-base-content/70">Consultando...</span>
          ) : configError ? (
            <span className="text-error">{configError}</span>
          ) : adminAddress ? (
            <span className="font-mono text-xs">
              {shortenAddress(adminAddress, 8)}
            </span>
          ) : (
            <span className="text-base-content/70">
              El programa no tiene GlobalConfig inicializado todavía.
            </span>
          )}
        </div>

        {!loadingConfig && adminAddress && signerAddress && (
          <p className="mt-3 text-sm">
            {isAdmin ? (
              <span className="font-semibold text-success">
                Tu cuenta actual coincide con la administradora.
              </span>
            ) : (
              <span className="text-base-content/70">
                Tu cuenta actual (
                <code className="font-mono text-xs">
                  {shortenAddress(signerAddress, 6)}
                </code>
                ) no coincide con la administradora. Cualquier transacción que
                envíes desde aquí será rechazada por el programa.
              </span>
            )}
          </p>
        )}
      </section>

      <section className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6">
        <p className="eyebrow">Organización</p>
        <h2 className="mt-1 font-display text-2xl font-semibold">
          Autorizar o revocar una dirección
        </h2>

        <form
          onSubmit={(event) => void handleCheck(event)}
          className="mt-4 space-y-3"
        >
          <div className="form-control w-full">
            <label
              htmlFor="admin-org-address"
              className="label pb-1 text-sm font-medium"
            >
              Dirección Solana de la organización
            </label>
            <input
              id="admin-org-address"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={orgInput}
              onChange={(event) => {
                setOrgInput(event.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Ej. BM8ZeSM158skutCk5qqMbUrHiQG6UBfU6vqkB9fKR3zR"
              className="input input-bordered min-h-11 w-full font-mono text-sm"
            />
          </div>

          {formError && (
            <div role="alert" className="alert alert-soft alert-error text-sm">
              <span>{formError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={checkingOrg}
            className="btn btn-outline min-h-11 border-base-300 px-5 text-sm font-semibold"
          >
            {checkingOrg ? "Consultando..." : "Consultar estado"}
          </button>
        </form>

        {lookedUp && (
          <div className="mt-5 space-y-4 border-t border-base-300 pt-5">
            <p className="text-sm">
              <code className="font-mono text-xs">
                {shortenAddress(lookedUp.address, 8)}
              </code>{" "}
              está{" "}
              <strong
                className={
                  lookedUp.organization?.active
                    ? "text-success"
                    : "text-base-content/70"
                }
              >
                {lookedUp.organization?.active
                  ? "autorizada"
                  : lookedUp.organization
                    ? "registrada pero revocada"
                    : "sin registrar"}
              </strong>
              .
            </p>

            <TxFeedbackBanner
              state={txState}
              loadingText="Enviando transacción en Devnet..."
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={
                  txState.status === "loading" ||
                  Boolean(lookedUp.organization?.active)
                }
                onClick={() => void handleRegister()}
                className="btn btn-primary min-h-11 px-5 text-sm font-semibold"
              >
                {txState.status === "loading"
                  ? "Enviando..."
                  : "Autorizar para crear bóvedas"}
              </button>
              {lookedUp.organization && (
                <button
                  type="button"
                  disabled={
                    txState.status === "loading" ||
                    !lookedUp.organization.active
                  }
                  onClick={() => void handleRevoke()}
                  className="btn btn-outline min-h-11 border-error px-5 text-sm font-semibold text-error"
                >
                  {txState.status === "loading"
                    ? "Enviando..."
                    : "Revocar autorización"}
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

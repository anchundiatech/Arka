"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useCreateVault } from "@/hooks/useCreateVault";
import { TxFeedbackBanner } from "@/components/ui/TxFeedbackBanner";
import { validateVaultCreationInput } from "@/lib/solana/vault-validation";

const PRESET_REGIONS = [
  { id: "101", label: "Región 101 — Zona Agrícola Norte" },
  { id: "102", label: "Región 102 — Valle Central" },
  { id: "103", label: "Región 103 — Cuenca Sur" },
];

export function CreateVaultForm() {
  const {
    configured,
    connected,
    organization,
    checkingOrganization,
    txState,
    createdVaultAddress,
    submitCreateVault,
  } = useCreateVault();

  const [vaultId, setVaultId] = useState(() =>
    Math.floor(Date.now() / 1000).toString(),
  );
  const [regionId, setRegionId] = useState("101");
  const [thresholdMm, setThresholdMm] = useState("150");
  const [windowDays, setWindowDays] = useState("7");
  const [localError, setLocalError] = useState<string | null>(null);

  const preview = validateVaultCreationInput({
    vaultId,
    regionId,
    thresholdMm,
    windowDays,
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const check = validateVaultCreationInput({
      vaultId,
      regionId,
      thresholdMm,
      windowDays,
    });
    if (!check.ok) {
      setLocalError(check.error);
      return;
    }
    setLocalError(null);
    await submitCreateVault({
      vaultId,
      regionId,
      thresholdMm,
      windowDays,
    });
  };

  if (!configured) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-warning bg-base-100 p-6 text-sm"
      >
        <p className="font-semibold text-warning">Configuración incompleta</p>
        <p className="mt-1 text-slate-700">
          Configura <code className="font-mono text-xs">NEXT_PUBLIC_PROGRAM_ID</code>{" "}
          y <code className="font-mono text-xs">NEXT_PUBLIC_USDC_MINT</code> en{" "}
          <code className="font-mono text-xs">.env.local</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!connected && (
        <div
          role="alert"
          className="rounded-xl border border-warning bg-base-100 p-5 text-sm"
        >
          <p className="font-semibold text-warning">Cuenta firmante requerida</p>
          <p className="mt-1 text-slate-700">
            Conecta tu cuenta de Solana Devnet desde el{" "}
            <Link href="/dashboard" className="font-semibold text-primary underline">
              Panel principal
            </Link>{" "}
            para firmar la creación de la bóveda.
          </p>
        </div>
      )}

      {connected && !checkingOrganization && (!organization || !organization.active) && (
        <div
          role="alert"
          className="rounded-xl border border-warning bg-base-100 p-5 text-sm"
        >
          <p className="font-semibold text-warning">
            Cuenta sin registro de organización activa
          </p>
          <p className="mt-1 text-slate-700">
            El contrato en Devnet exige que la cuenta creadora esté autorizada
            como organización activa (<code className="font-mono text-xs">registerOrganization</code>).
            Puedes revisar el formulario y probar con una cuenta autorizada.
          </p>
        </div>
      )}

      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="space-y-5 rounded-xl border border-base-300 bg-base-100 p-5 sm:p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="form-control w-full">
            <label
              htmlFor="vault-id-input"
              className="label pb-1.5 text-sm font-medium text-base-content"
            >
              Identificador único de bóveda
            </label>
            <input
              id="vault-id-input"
              type="text"
              inputMode="numeric"
              required
              value={vaultId}
              onChange={(event) => setVaultId(event.target.value)}
              className="input input-bordered min-h-11 w-full border-base-300 bg-base-100 font-mono text-sm text-base-content"
            />
          </div>

          <div className="form-control w-full">
            <label
              htmlFor="vault-region-input"
              className="label pb-1.5 text-sm font-medium text-base-content"
            >
              Región (código numérico)
            </label>
            <input
              id="vault-region-input"
              type="number"
              min={1}
              step={1}
              required
              value={regionId}
              onChange={(event) => setRegionId(event.target.value)}
              className="input input-bordered min-h-11 w-full border-base-300 bg-base-100 text-sm text-base-content"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESET_REGIONS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setRegionId(preset.id)}
                  className={`btn btn-xs min-h-9 border-base-300 ${
                    regionId === preset.id
                      ? "btn-primary"
                      : "btn-outline text-slate-700"
                  }`}
                >
                  {preset.id}
                </button>
              ))}
            </div>
          </div>

          <div className="form-control w-full">
            <label
              htmlFor="vault-threshold-input"
              className="label pb-1.5 text-sm font-medium text-base-content"
            >
              Umbral de lluvia acumulada (mm)
            </label>
            <input
              id="vault-threshold-input"
              type="number"
              min={1}
              step={1}
              required
              value={thresholdMm}
              onChange={(event) => setThresholdMm(event.target.value)}
              className="input input-bordered min-h-11 w-full border-base-300 bg-base-100 text-sm text-base-content"
            />
          </div>

          <div className="form-control w-full">
            <label
              htmlFor="vault-window-input"
              className="label pb-1.5 text-sm font-medium text-base-content"
            >
              Ventana de medición (días)
            </label>
            <input
              id="vault-window-input"
              type="number"
              min={1}
              max={365}
              step={1}
              required
              value={windowDays}
              onChange={(event) => setWindowDays(event.target.value)}
              className="input input-bordered min-h-11 w-full border-base-300 bg-base-100 text-sm text-base-content"
            />
          </div>
        </div>

        <div className="rounded-lg border border-base-300 bg-base-200 p-4 text-sm">
          <p className="font-semibold text-base-content">
            Resumen de configuración
          </p>
          {preview.ok ? (
            <p className="mt-1 text-slate-700">
              Se creará la bóveda{" "}
              <strong className="font-mono text-base-content">
                #{preview.value.vaultId.toString()}
              </strong>{" "}
              para la <strong>Región {preview.value.regionId}</strong>. Se
              activará cuando el oráculo reporte al menos{" "}
              <strong>{preview.value.thresholdMm} mm</strong> de lluvia en{" "}
              <strong>{preview.value.windowDays} días</strong>.
            </p>
          ) : (
            <p className="mt-1 text-error">{preview.error}</p>
          )}
        </div>

        {localError && (
          <div
            role="alert"
            className="rounded-lg border border-error bg-red-50 p-3 text-sm text-error"
          >
            {localError}
          </div>
        )}

        <TxFeedbackBanner
          state={txState}
          loadingText="Creando bóveda y su cuenta USDC en Solana Devnet..."
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={
              !connected ||
              checkingOrganization ||
              txState.status === "loading" ||
              !organization?.active
            }
            className="btn btn-primary min-h-11 px-6 text-sm font-semibold"
          >
            {txState.status === "loading"
              ? "Creando bóveda..."
              : "Confirmar y crear bóveda"}
          </button>

          {createdVaultAddress && (
            <Link
              href={`/dashboard/vault/${createdVaultAddress}`}
              className="btn btn-outline min-h-11 border-primary px-5 text-sm font-semibold text-primary"
            >
              Abrir bóveda creada
            </Link>
          )}
        </div>
      </form>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { TxFeedbackBanner } from "@/components/ui/TxFeedbackBanner";
import type { TxActionState } from "@/hooks/useTxAction";
import {
  validateVaultCreationInput,
  type VaultCreationInput,
} from "@/lib/solana/vault-validation";

const PRESET_REGIONS = [
  { id: "101", label: "Zona Agrícola Norte" },
  { id: "102", label: "Valle Central" },
  { id: "103", label: "Cuenca Sur" },
];

export interface CreateVaultFormProps {
  configured: boolean;
  connected: boolean;
  organizationError: string | null;
  checkingOrganization: boolean;
  organizationActive: boolean;
  txState: TxActionState;
  createdVaultAddress: string | null;
  onSubmit: (input: VaultCreationInput) => Promise<string | null>;
}

export function CreateVaultForm({
  configured,
  connected,
  organizationError,
  checkingOrganization,
  organizationActive,
  txState,
  createdVaultAddress,
  onSubmit,
}: CreateVaultFormProps) {
  const [alias, setAlias] = useState("");
  const [vaultId, setVaultId] = useState(() =>
    Math.floor(Date.now() / 1000).toString(),
  );
  const [regionId, setRegionId] = useState("101");
  const [thresholdMm, setThresholdMm] = useState("150");
  const [windowDays, setWindowDays] = useState("7");
  const [localError, setLocalError] = useState<string | null>(null);

  const values: VaultCreationInput = {
    alias,
    vaultId,
    regionId,
    thresholdMm,
    windowDays,
  };
  const preview = validateVaultCreationInput(values);
  const describedBy = `vault-preview${localError ? " vault-form-error" : ""}`;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const check = validateVaultCreationInput(values);
    if (!check.ok) {
      setLocalError(check.error);
      return;
    }
    setLocalError(null);
    await onSubmit(values);
  };

  if (!configured) {
    return (
      <div role="alert" className="alert alert-soft alert-warning alert-vertical items-start gap-2">
        <span className="font-semibold">Configuración incompleta</span>
        <span className="text-sm text-base-content/75">
          Configura{" "}
          <code className="font-mono text-xs">NEXT_PUBLIC_PROGRAM_ID</code> y{" "}
          <code className="font-mono text-xs">NEXT_PUBLIC_USDC_MINT</code> en{" "}
          <code className="font-mono text-xs">.env.local</code>.
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {!connected && (
        <div role="alert" className="alert alert-soft alert-warning alert-vertical items-start gap-2">
          <span className="font-semibold">Cuenta firmante requerida</span>
          <span className="text-sm text-base-content/75">
            Conecta tu cuenta de Solana Devnet desde el{" "}
            <Link href="/org" className="font-semibold text-primary underline underline-offset-4">
              panel de organización
            </Link>{" "}
            para firmar la creación de la bóveda.
          </span>
        </div>
      )}

      {connected && organizationError && (
        <div role="alert" className="alert alert-soft alert-error">
          <span>{organizationError}</span>
        </div>
      )}

      {connected &&
        !checkingOrganization &&
        !organizationError &&
        !organizationActive && (
          <div role="alert" className="alert alert-soft alert-warning alert-vertical items-start gap-2">
            <span className="font-semibold">
              tu organización aún no está autorizada
            </span>
            <span className="text-sm text-base-content/75">
              El contrato exige que la cuenta creadora esté registrada como
              organización activa. Solicita su registro antes de crear bóvedas.
            </span>
          </div>
        )}

      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="space-y-6 rounded-box border border-base-300 bg-base-100 p-5 sm:p-6"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="form-control w-full sm:col-span-2">
            <label
              htmlFor="vault-alias-input"
              className="label pb-1.5 text-sm font-medium"
            >
              Nombre de la bóveda
            </label>
            <input
              id="vault-alias-input"
              type="text"
              maxLength={60}
              required
              value={alias}
              onChange={(event) => setAlias(event.target.value)}
              className="input input-bordered min-h-11 w-full text-sm"
              placeholder="Ej. Reserva de emergencia Parroquia Norte"
            />
            <span className="label-text-alt mt-1 text-xs text-base-content/60">
              Etiqueta local para tu equipo; el contrato guarda el identificador numérico.
            </span>
          </div>

          <div className="form-control w-full">
            <label
              htmlFor="vault-id-input"
              className="label pb-1.5 text-sm font-medium"
            >
              Identificador único de bóveda
            </label>
            <input
              id="vault-id-input"
              type="text"
              inputMode="numeric"
              required
              value={vaultId}
              aria-invalid={localError !== null}
              aria-describedby={describedBy}
              onChange={(event) => setVaultId(event.target.value)}
              className="input input-bordered min-h-11 w-full font-mono text-sm"
            />
          </div>

          <div className="form-control w-full">
            <label
              htmlFor="vault-region-input"
              className="label pb-1.5 text-sm font-medium"
            >
              Zona (código numérico)
            </label>
            <input
              id="vault-region-input"
              type="number"
              min={1}
              step={1}
              required
              value={regionId}
              aria-invalid={localError !== null}
              aria-describedby={describedBy}
              onChange={(event) => setRegionId(event.target.value)}
              className="input input-bordered min-h-11 w-full text-sm"
            />
            <div
              role="group"
              aria-label="Zonas predefinidas"
              className="mt-2 flex flex-wrap gap-1.5"
            >
              {PRESET_REGIONS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={regionId === preset.id}
                  onClick={() => setRegionId(preset.id)}
                  className={`btn btn-sm min-h-11 px-3 text-xs ${
                    regionId === preset.id
                      ? "btn-primary"
                      : "btn-outline border-base-300"
                  }`}
                >
                  <span className="font-mono">{preset.id}</span>
                  <span className="hidden sm:inline">· {preset.label}</span>
                  <span className="sr-only sm:hidden">{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="form-control w-full">
            <label
              htmlFor="vault-threshold-input"
              className="label pb-1.5 text-sm font-medium"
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
              aria-invalid={localError !== null}
              aria-describedby={describedBy}
              onChange={(event) => setThresholdMm(event.target.value)}
              className="input input-bordered min-h-11 w-full text-sm"
            />
          </div>

          <div className="form-control w-full">
            <label
              htmlFor="vault-window-input"
              className="label pb-1.5 text-sm font-medium"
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
              aria-invalid={localError !== null}
              aria-describedby={describedBy}
              onChange={(event) => setWindowDays(event.target.value)}
              className="input input-bordered min-h-11 w-full text-sm"
            />
          </div>
        </div>

        <div
          id="vault-preview"
          role="status"
          className="rounded-field border border-base-300 bg-base-200 p-4 text-sm"
        >
          <p className="eyebrow">Resumen de configuración</p>
          {preview.ok ? (
            <p className="mt-2 text-base-content/75">
              Se creará la bóveda{" "}
              <strong className="font-display">{alias.trim() || "Sin nombre"}</strong>{" "}
              con ID <strong className="font-mono">#{preview.value.vaultId.toString()}</strong>{" "}
              para la <strong>Zona {preview.value.regionId}</strong>. Se activará
              con al menos <strong>{preview.value.thresholdMm} mm</strong> de
              lluvia en <strong>{preview.value.windowDays} días</strong>.
            </p>
          ) : (
            <p className="mt-2 text-error">{preview.error}</p>
          )}
        </div>

        {localError && (
          <div
            id="vault-form-error"
            role="alert"
            className="alert alert-soft alert-error"
          >
            <span>{localError}</span>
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
              !organizationActive
            }
            className="btn btn-primary min-h-11 px-6 text-sm font-semibold"
          >
            {txState.status === "loading"
              ? "Creando bóveda..."
              : "Confirmar y crear bóveda"}
          </button>

          {createdVaultAddress && (
            <Link
              href={`/vault/${createdVaultAddress}`}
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

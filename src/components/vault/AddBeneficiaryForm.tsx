"use client";

import { useState, type FormEvent } from "react";
import type { TxActionState } from "@/hooks/useTxAction";
import {
  useBeneficiaryDirectory,
  type BeneficiaryProfileDTO,
} from "@/hooks/useBeneficiaryDirectory";
import { validateEmail } from "@/lib/auth/email-validation";
import {
  formatBpsAsPercent,
  MAX_TOTAL_SHARES_BPS,
} from "@/lib/solana/amounts";
import { validateAddBeneficiaryInput } from "@/lib/solana/vault-validation";
import { TxFeedbackBanner } from "@/components/ui/TxFeedbackBanner";

type RegistrationMode = "email" | "wallet";

export function AddBeneficiaryForm({
  disabled,
  currentTotalBps,
  existingWallets,
  txState,
  onAddBeneficiary,
}: {
  disabled: boolean;
  currentTotalBps: number;
  existingWallets: readonly string[];
  txState: TxActionState;
  onAddBeneficiary: (
    walletInput: string,
    percentInput: string,
  ) => Promise<boolean>;
}) {
  const { resolveEmail } = useBeneficiaryDirectory();

  const [mode, setMode] = useState<RegistrationMode>("email");
  const [emailInput, setEmailInput] = useState("");
  const [resolvedProfile, setResolvedProfile] =
    useState<BeneficiaryProfileDTO | null>(null);
  const [resolvingEmail, setResolvingEmail] = useState(false);

  const [walletInput, setWalletInput] = useState("");
  const [percentInput, setPercentInput] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const remainingBps = Math.max(0, MAX_TOTAL_SHARES_BPS - currentTotalBps);
  const isFull = remainingBps === 0;
  const isBusy = txState.status === "loading" || resolvingEmail;
  const describedBy = `beneficiary-quota${localError ? " beneficiary-error" : ""}`;

  const handleLookupEmail = async (): Promise<BeneficiaryProfileDTO | null> => {
    const emailValidation = validateEmail(emailInput);
    if (!emailValidation.valid) {
      setLocalError(emailValidation.error);
      return null;
    }

    setLocalError(null);
    setResolvingEmail(true);
    try {
      const profile = await resolveEmail(emailInput);
      setResolvedProfile(profile);
      return profile;
    } catch (err) {
      setResolvedProfile(null);
      setLocalError(
        err instanceof Error
          ? err.message
          : "No se pudo encontrar ese correo en el directorio.",
      );
      return null;
    } finally {
      setResolvingEmail(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    let targetWallet = walletInput;
    if (mode === "email") {
      const normalized = emailInput.trim().toLowerCase();
      const profile =
        resolvedProfile && resolvedProfile.email === normalized
          ? resolvedProfile
          : await handleLookupEmail();
      if (!profile) {
        return;
      }
      targetWallet = profile.walletAddress;
    }

    const check = validateAddBeneficiaryInput({
      walletInput: targetWallet,
      percentInput,
      currentTotalBps,
      existingWallets,
    });
    if (!check.ok) {
      setLocalError(check.error);
      return;
    }

    setLocalError(null);
    const ok = await onAddBeneficiary(
      check.value.walletAddress,
      percentInput.trim(),
    );
    if (ok) {
      setEmailInput("");
      setResolvedProfile(null);
      setWalletInput("");
      setPercentInput("");
    }
  };

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className="space-y-5 rounded-box border border-base-300 bg-base-100 p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="eyebrow">Beneficiarios</p>
          <h2 className="mt-1 font-display text-2xl font-semibold">
            Registrar beneficiario
          </h2>
        </div>
        <span
          id="beneficiary-quota"
          className="font-mono text-xs text-base-content/70"
        >
          Por asignar: {formatBpsAsPercent(remainingBps)}
        </span>
      </div>

      {isFull ? (
        <div className="alert alert-soft alert-info">
          <span>Ya se repartió el 100 % del fondo entre los beneficiarios.</span>
        </div>
      ) : (
        <>
          <div
            role="group"
            aria-label="Método de registro"
            className="flex gap-2"
          >
            <button
              type="button"
              aria-pressed={mode === "email"}
              onClick={() => {
                setMode("email");
                setLocalError(null);
              }}
              className={`btn btn-sm min-h-11 flex-1 text-xs font-semibold ${
                mode === "email"
                  ? "btn-primary"
                  : "btn-outline border-base-300"
              }`}
            >
              Por correo electrónico
            </button>
            <button
              type="button"
              aria-pressed={mode === "wallet"}
              onClick={() => {
                setMode("wallet");
                setLocalError(null);
              }}
              className={`btn btn-sm min-h-11 flex-1 text-xs font-semibold ${
                mode === "wallet"
                  ? "btn-primary"
                  : "btn-outline border-base-300"
              }`}
            >
              Avanzado: código de cuenta
            </button>
          </div>

          {mode === "email" ? (
            <div className="space-y-2">
              <div className="form-control w-full">
                <label
                  htmlFor="beneficiary-email-input"
                  className="label pb-1.5 text-sm font-medium"
                >
                  Correo electrónico del beneficiario
                </label>
                <div className="flex gap-2">
                  <input
                    id="beneficiary-email-input"
                    type="email"
                    autoComplete="email"
                    disabled={disabled || isBusy}
                    value={emailInput}
                    aria-invalid={localError !== null}
                    aria-describedby={describedBy}
                    onChange={(event) => {
                      setEmailInput(event.target.value);
                      setResolvedProfile(null);
                      if (localError) setLocalError(null);
                    }}
                    placeholder="beneficiario@ejemplo.com"
                    className="input input-bordered min-h-11 flex-1 text-sm"
                  />
                  <button
                    type="button"
                    disabled={disabled || isBusy}
                    onClick={() => void handleLookupEmail()}
                    className="btn btn-outline min-h-11 border-base-300 px-3 text-xs font-medium"
                  >
                    {resolvingEmail ? "Buscando..." : "Buscar"}
                  </button>
                </div>
              </div>

              <div aria-live="polite">
                {resolvedProfile && (
                  <div className="alert alert-soft alert-success alert-vertical items-start gap-0.5 text-xs">
                    <span className="font-semibold">
                      Cuenta encontrada en el directorio
                      {resolvedProfile.fullName
                        ? `: ${resolvedProfile.fullName}`
                        : ""}
                    </span>
                    <span className="text-base-content/70">
                      Recibirá su apoyo en la billetera vinculada a su correo.
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="form-control w-full">
              <label
                htmlFor="beneficiary-wallet-input"
                className="label pb-1.5 text-sm font-medium"
              >
                Código de cuenta del beneficiario
              </label>
              <p className="-mt-0.5 mb-1.5 text-xs text-base-content/60">
                Solo si el beneficiario usa su propia billetera digital. Si no,
                regístralo por correo.
              </p>
              <input
                id="beneficiary-wallet-input"
                type="text"
                disabled={disabled || isBusy}
                value={walletInput}
                aria-invalid={localError !== null}
                aria-describedby={describedBy}
                onChange={(event) => {
                  setWalletInput(event.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder="Pega el código que te compartió"
                className="input input-bordered min-h-11 w-full font-mono text-sm"
              />
            </div>
          )}

          <div className="form-control w-full">
            <label
              htmlFor="beneficiary-percent-input"
              className="label pb-1.5 text-sm font-medium"
            >
              ¿Qué parte del fondo recibirá? (1 % – 100 %)
            </label>
            <input
              id="beneficiary-percent-input"
              type="text"
              inputMode="decimal"
              disabled={disabled || isBusy}
              value={percentInput}
              aria-invalid={localError !== null}
              aria-describedby={describedBy}
              onChange={(event) => {
                setPercentInput(event.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="Ej. 40 o 25.5"
              className="input input-bordered min-h-11 w-full text-sm"
            />
          </div>

          {localError && (
            <div id="beneficiary-error" role="alert" className="alert alert-soft alert-error">
              <span>{localError}</span>
            </div>
          )}

          <TxFeedbackBanner
            state={txState}
            loadingText="Registrando beneficiario..."
          />

          <button
            type="submit"
            disabled={disabled || isBusy}
            className="btn btn-primary min-h-11 w-full text-sm font-semibold sm:w-auto sm:px-6"
          >
            {resolvingEmail
              ? "Buscando correo..."
              : txState.status === "loading"
                ? "Registrando..."
                : "Registrar beneficiario"}
          </button>
        </>
      )}
    </form>
  );
}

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
import { shortenAddress } from "@/lib/solana/signer";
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
      className="space-y-4 rounded-xl border border-base-300 bg-base-100 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-base-content">
          Registrar beneficiario
        </h2>
        <span className="text-xs font-medium text-slate-700">
          Cupo restante: {formatBpsAsPercent(remainingBps)}
        </span>
      </div>

      {isFull ? (
        <p className="rounded-lg border border-base-300 bg-base-200 p-3 text-sm text-slate-700">
          Ya se asignó el 100 % de participación entre los beneficiarios.
        </p>
      ) : (
        <>
          <div className="flex gap-2" role="group" aria-label="Método de registro">
            <button
              type="button"
              onClick={() => {
                setMode("email");
                setLocalError(null);
              }}
              className={`btn btn-sm min-h-11 flex-1 text-xs font-semibold ${
                mode === "email"
                  ? "btn-primary"
                  : "btn-outline border-base-300 text-base-content"
              }`}
            >
              Por correo electrónico
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("wallet");
                setLocalError(null);
              }}
              className={`btn btn-sm min-h-11 flex-1 text-xs font-semibold ${
                mode === "wallet"
                  ? "btn-primary"
                  : "btn-outline border-base-300 text-base-content"
              }`}
            >
              Por dirección Solana
            </button>
          </div>

          {mode === "email" ? (
            <div className="space-y-2">
              <div className="form-control w-full">
                <label
                  htmlFor="beneficiary-email-input"
                  className="label pb-1.5 text-sm font-medium text-base-content"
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
                    onChange={(event) => {
                      setEmailInput(event.target.value);
                      setResolvedProfile(null);
                      if (localError) setLocalError(null);
                    }}
                    placeholder="beneficiario@ejemplo.com"
                    className="input input-bordered min-h-11 flex-1 border-base-300 bg-base-100 text-sm text-base-content"
                  />
                  <button
                    type="button"
                    disabled={disabled || isBusy}
                    onClick={() => void handleLookupEmail()}
                    className="btn btn-outline min-h-11 border-base-300 px-3 text-xs font-medium text-base-content"
                  >
                    {resolvingEmail ? "Buscando..." : "Buscar"}
                  </button>
                </div>
              </div>

              {resolvedProfile && (
                <div className="rounded-lg border border-success bg-green-50 p-3 text-xs text-base-content">
                  <p className="font-semibold text-success">
                    Cuenta encontrada en directorio
                    {resolvedProfile.fullName
                      ? `: ${resolvedProfile.fullName}`
                      : ""}
                  </p>
                  <p className="mt-0.5 font-mono text-slate-700">
                    Solana: {shortenAddress(resolvedProfile.walletAddress, 6)}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="form-control w-full">
              <label
                htmlFor="beneficiary-wallet-input"
                className="label pb-1.5 text-sm font-medium text-base-content"
              >
                Dirección Solana del beneficiario
              </label>
              <input
                id="beneficiary-wallet-input"
                type="text"
                disabled={disabled || isBusy}
                value={walletInput}
                onChange={(event) => {
                  setWalletInput(event.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder="Ej. 4mSqyfgNURaQS2v9FkuntZNYFp4fRgoo2fwK24hsMBXv"
                className="input input-bordered min-h-11 w-full border-base-300 bg-base-100 font-mono text-xs sm:text-sm text-base-content"
              />
            </div>
          )}

          <div className="form-control w-full">
            <label
              htmlFor="beneficiary-percent-input"
              className="label pb-1.5 text-sm font-medium text-base-content"
            >
              Porcentaje de asignación (1 % – 100 %)
            </label>
            <input
              id="beneficiary-percent-input"
              type="text"
              inputMode="decimal"
              disabled={disabled || isBusy}
              value={percentInput}
              onChange={(event) => {
                setPercentInput(event.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="Ej. 40 o 25.5"
              className="input input-bordered min-h-11 w-full border-base-300 bg-base-100 text-sm text-base-content"
            />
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
            loadingText="Registrando beneficiario en Solana Devnet..."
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

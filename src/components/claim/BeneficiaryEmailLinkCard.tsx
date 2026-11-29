"use client";

import { useCallback, useState, type FormEvent } from "react";
import { useArkaAuth } from "@/hooks/useArkaAuth";
import { useAsyncResource } from "@/hooks/useAsyncResource";
import {
  useBeneficiaryDirectory,
  type BeneficiaryProfileDTO,
} from "@/hooks/useBeneficiaryDirectory";
import { validateEmail } from "@/lib/auth/email-validation";

export function BeneficiaryEmailLinkCard({
  walletAddress,
}: {
  walletAddress: string;
}) {
  const { email: authEmail } = useArkaAuth();
  const { lookupWallets, linkProfile } = useBeneficiaryDirectory();

  const [emailInput, setEmailInput] = useState(() => authEmail ?? "");
  const [nameInput, setNameInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedProfile, setSavedProfile] =
    useState<BeneficiaryProfileDTO | null>(null);

  const fetchExisting = useCallback(async () => {
    const rows = await lookupWallets([walletAddress]);
    return rows[0] ?? null;
  }, [lookupWallets, walletAddress]);

  const { data: existingProfile, refresh } =
    useAsyncResource<BeneficiaryProfileDTO | null>(
      null,
      walletAddress.length > 0,
      fetchExisting,
      "",
    );

  const activeProfile = savedProfile ?? existingProfile;
  const emailValue = emailInput || authEmail || "";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetEmail = emailValue.trim();
    const emailValidation = validateEmail(targetEmail);
    if (!emailValidation.valid) {
      setSaveError(emailValidation.error);
      return;
    }

    setSaveError(null);
    setSaving(true);
    try {
      const profile = await linkProfile({
        email: targetEmail,
        walletAddress,
        fullName: nameInput.trim() || undefined,
      });
      setSavedProfile(profile);
      await refresh();
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "No se pudo vincular tu correo. Inténtalo de nuevo.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-labelledby="link-email-heading"
      className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6"
    >
      <p className="eyebrow">Tu perfil de beneficiario</p>
      <h2
        id="link-email-heading"
        className="mt-1 font-display text-2xl font-semibold"
      >
        Vincular tu correo
      </h2>
      <p className="mt-2 text-sm text-base-content/70">
        Así la organización podrá registrarte usando solo tu correo y
        reconocerte en la lista de beneficiarios.
      </p>

      <div aria-live="polite">
        {activeProfile && (
          <div className="alert alert-soft alert-success mt-4 alert-vertical items-start gap-0.5 text-sm">
            <span className="font-semibold">
              Correo vinculado: {activeProfile.email}
              {activeProfile.fullName ? ` (${activeProfile.fullName})` : ""}
            </span>
          </div>
        )}
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="mt-5 space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="form-control w-full">
            <label
              htmlFor="claim-link-email"
              className="label pb-1 text-sm font-medium"
            >
              Tu correo electrónico
            </label>
            <input
              id="claim-link-email"
              type="email"
              autoComplete="email"
              disabled={saving}
              value={emailValue}
              aria-invalid={saveError !== null}
              aria-describedby={saveError ? "link-email-error" : undefined}
              onChange={(event) => {
                setEmailInput(event.target.value);
                if (saveError) setSaveError(null);
              }}
              placeholder="beneficiario@ejemplo.com"
              className="input input-bordered min-h-11 w-full text-sm"
            />
          </div>

          <div className="form-control w-full">
            <label
              htmlFor="claim-link-name"
              className="label pb-1 text-sm font-medium"
            >
              Nombre (opcional)
            </label>
            <input
              id="claim-link-name"
              type="text"
              disabled={saving}
              value={nameInput}
              onChange={(event) => setNameInput(event.target.value)}
              placeholder="Ej. María López"
              className="input input-bordered min-h-11 w-full text-sm"
            />
          </div>
        </div>

        {saveError && (
          <div
            id="link-email-error"
            role="alert"
            className="alert alert-soft alert-error"
          >
            <span>{saveError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="btn btn-outline min-h-11 border-primary px-5 text-sm font-semibold text-primary sm:w-auto"
        >
          {saving
            ? "Guardando vínculo..."
            : activeProfile
              ? "Actualizar correo vinculado"
              : "Vincular correo a esta cuenta"}
        </button>
      </form>
    </section>
  );
}

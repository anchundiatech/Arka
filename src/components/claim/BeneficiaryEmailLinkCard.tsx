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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetEmail = (emailInput.trim() || authEmail || "").trim();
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
          : "No se pudo vincular tu correo en Supabase.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-labelledby="link-email-heading"
      className="rounded-xl border border-base-300 bg-base-100 p-5"
    >
      <h2
        id="link-email-heading"
        className="text-base font-semibold text-base-content"
      >
        Vincular correo para recibir asignaciones
      </h2>
      <p className="mt-1 text-sm text-slate-700">
        Asocia tu correo electrónico a esta cuenta Solana para que el dueño de la
        organización pueda registrarte usando solo tu correo.
      </p>

      {activeProfile && (
        <div className="mt-3 rounded-lg border border-success bg-green-50 p-3 text-xs text-base-content">
          <p className="font-semibold text-success">
            Correo vinculado: {activeProfile.email}
            {activeProfile.fullName ? ` (${activeProfile.fullName})` : ""}
          </p>
        </div>
      )}

      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="mt-4 space-y-3"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="form-control w-full">
            <label
              htmlFor="claim-link-email"
              className="label pb-1 text-xs font-medium text-base-content"
            >
              Tu correo electrónico
            </label>
            <input
              id="claim-link-email"
              type="email"
              autoComplete="email"
              disabled={saving}
              value={emailInput || authEmail || ""}
              onChange={(event) => {
                setEmailInput(event.target.value);
                if (saveError) setSaveError(null);
              }}
              placeholder="beneficiario@ejemplo.com"
              className="input input-bordered min-h-11 w-full border-base-300 bg-base-100 text-sm text-base-content"
            />
          </div>

          <div className="form-control w-full">
            <label
              htmlFor="claim-link-name"
              className="label pb-1 text-xs font-medium text-base-content"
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
              className="input input-bordered min-h-11 w-full border-base-300 bg-base-100 text-sm text-base-content"
            />
          </div>
        </div>

        {saveError && (
          <div
            role="alert"
            className="rounded-lg border border-error bg-red-50 p-3 text-sm text-error"
          >
            {saveError}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="btn btn-outline min-h-11 w-full border-primary px-5 text-sm font-semibold text-primary hover:bg-base-200 sm:w-auto"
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

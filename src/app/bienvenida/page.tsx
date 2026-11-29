"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { HOME_BY_ROLE } from "@/components/auth/role-ui";
import { Navbar } from "@/components/ui/Navbar";
import { useArkaAuth } from "@/hooks/useArkaAuth";
import { useArkaRole } from "@/hooks/useArkaRole";

type ChoosableRole = "ong" | "beneficiario";

const OPTIONS: {
  role: ChoosableRole;
  title: string;
  description: string;
  points: string[];
  icon: ReactNode;
}[] = [
  {
    role: "ong",
    title: "Soy una organización",
    description:
      "ONG, cooperativa, municipio o donante que quiere preparar un fondo de emergencia para una comunidad.",
    points: [
      "Crea bóvedas y define cuánta lluvia activa la ayuda",
      "Aporta fondos y registra a las familias beneficiarias",
      "Requiere que el equipo de ARKA verifique tu organización",
    ],
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
        <path d="M4 20V9l8-5 8 5v11" />
        <path d="M9 20v-6h6v6" />
      </svg>
    ),
  },
  {
    role: "beneficiario",
    title: "Soy agricultor o familia beneficiaria",
    description:
      "Una organización te registró (o te registrará) para recibir apoyo cuando ocurra una emergencia climática.",
    points: [
      "Ve los apoyos que te asignaron",
      "Cobra tu parte cuando se active la emergencia",
      "No necesitas crear ni administrar nada",
    ],
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
      </svg>
    ),
  },
];

export default function WelcomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <AuthGuard>
        <RoleChooser />
      </AuthGuard>
    </div>
  );
}

function RoleChooser() {
  const router = useRouter();
  const { email } = useArkaAuth();
  const { role, loading, needsOnboarding, chooseRole } = useArkaRole();
  const [selected, setSelected] = useState<ChoosableRole | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Quien ya tiene rol no necesita esta pantalla.
  useEffect(() => {
    if (!loading && !needsOnboarding && role) {
      router.replace(HOME_BY_ROLE[role]);
    }
  }, [loading, needsOnboarding, role, router]);

  const handleContinue = async () => {
    if (!selected) return;
    setSaving(true);
    setSaveError(null);
    try {
      await chooseRole(selected);
      router.replace(HOME_BY_ROLE[selected]);
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "No pudimos guardar tu elección. Inténtalo de nuevo.",
      );
      setSaving(false);
    }
  };

  if (loading || !needsOnboarding) {
    return (
      <main
        id="main"
        className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-12"
      >
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-field border border-base-300 bg-base-100 px-6 py-4"
        >
          <span className="loading loading-spinner loading-md text-primary" aria-hidden="true" />
          <span className="text-sm text-base-content/70">Cargando tu perfil...</span>
        </div>
      </main>
    );
  }

  return (
    <main
      id="main"
      className="mx-auto w-full max-w-3xl flex-1 space-y-8 px-4 py-10 sm:px-6 sm:py-14"
    >
      <section>
        <p className="eyebrow">Bienvenida{email ? ` · ${email}` : ""}</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
          ¿Cómo vas a usar ARKA?
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-base-content/70">
          Elige la opción que te describe. Así te mostramos solo lo que
          necesitas.
        </p>
      </section>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">Tipo de perfil</legend>
        {OPTIONS.map((option) => {
          const isSelected = selected === option.role;
          return (
            <label
              key={option.role}
              className={`flex cursor-pointer flex-col gap-4 rounded-box border-2 bg-base-100 p-5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-primary ${
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-base-300 hover:border-base-content/30"
              }`}
            >
              <input
                type="radio"
                name="arka-role"
                value={option.role}
                checked={isSelected}
                onChange={() => setSelected(option.role)}
                disabled={saving}
                className="sr-only"
              />
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-field ${
                    isSelected
                      ? "bg-primary text-primary-content"
                      : "bg-base-200 text-base-content/75"
                  }`}
                >
                  {option.icon}
                </span>
                <span
                  aria-hidden="true"
                  className={`mt-1 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                    isSelected ? "border-primary" : "border-base-300"
                  }`}
                >
                  {isSelected && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                </span>
              </div>
              <div>
                <p className="font-display text-xl font-semibold">{option.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-base-content/70">
                  {option.description}
                </p>
              </div>
              <ul className="space-y-1.5 border-t border-base-300 pt-3 text-sm text-base-content/75">
                {option.points.map((point) => (
                  <li key={point} className="flex gap-2">
                    <span aria-hidden="true" className="text-primary">✓</span>
                    {point}
                  </li>
                ))}
              </ul>
            </label>
          );
        })}
      </fieldset>

      {saveError && (
        <div role="alert" className="alert alert-soft alert-error">
          <span>{saveError}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          disabled={!selected || saving}
          onClick={() => void handleContinue()}
          className="btn btn-primary min-h-12 px-8 text-sm font-semibold"
        >
          {saving ? (
            <>
              <span className="loading loading-spinner loading-sm" aria-hidden="true" />
              Guardando...
            </>
          ) : (
            "Continuar"
          )}
        </button>
        <p className="text-xs text-base-content/60">
          Tu elección queda guardada. Si necesitas cambiarla, escribe al equipo
          de ARKA.
        </p>
      </div>
    </main>
  );
}

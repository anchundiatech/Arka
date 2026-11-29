"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useArkaAuth } from "@/hooks/useArkaAuth";
import {
  validateEmail,
  validateEmailCode,
} from "@/lib/auth/email-validation";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 30;

function Spinner() {
  return (
    <span className="loading loading-spinner loading-sm" aria-hidden="true" />
  );
}

export function EmailLoginForm() {
  const {
    configured,
    configStatus,
    phase,
    pendingEmail,
    errorMessage,
    lastLoginProvider,
    sendEmailCode,
    resendEmailCode,
    verifyEmailCode,
    cancelLogin,
    retryConfig,
  } = useArkaAuth();

  const [emailInput, setEmailInput] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  const isAwaitingCode = phase === "awaiting_code" || phase === "verifying";
  const isSending = phase === "sending";
  const isVerifying = phase === "verifying";
  const isAuthenticated = phase === "authenticated";
  const errorId = isAwaitingCode ? "otp-error" : "email-error";
  const targetEmail = pendingEmail ?? emailInput.trim();

  // Mueve el foco al campo relevante de cada paso.
  useEffect(() => {
    if (isAwaitingCode) {
      codeRef.current?.focus();
    } else if (phase === "idle" || phase === "error") {
      emailRef.current?.focus();
    }
  }, [isAwaitingCode, phase]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const submitCode = (code: string) => {
    const validation = validateEmailCode(code);
    if (!validation.valid) {
      setLocalError(validation.error);
      return;
    }
    setLocalError(null);
    setResendNotice(null);
    verifyEmailCode(code);
  };

  const handleSendCode = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateEmail(emailInput);
    if (!validation.valid) {
      setLocalError(validation.error);
      return;
    }
    setLocalError(null);
    setResendNotice(null);
    setCodeInput("");
    // La espera para reenviar arranca con el primer envío.
    setCooldown(RESEND_COOLDOWN_SECONDS);
    sendEmailCode(emailInput.trim().toLowerCase());
  };

  const handleVerifyCode = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitCode(codeInput.trim());
  };

  const handleCodeChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, OTP_LENGTH);
    setCodeInput(digits);
    if (localError) setLocalError(null);
    // Envía automáticamente al completar los dígitos (también al pegar).
    if (digits.length === OTP_LENGTH && !isVerifying) {
      submitCode(digits);
    }
  };

  const handleResend = () => {
    if (cooldown > 0 || !targetEmail) return;
    setLocalError(null);
    setCodeInput("");
    resendEmailCode(targetEmail);
    setCooldown(RESEND_COOLDOWN_SECONDS);
    setResendNotice(`Enviamos un nuevo código a ${targetEmail}.`);
  };

  const handleReset = () => {
    setLocalError(null);
    setResendNotice(null);
    setCodeInput("");
    setCooldown(0);
    cancelLogin();
  };

  if (!configured) {
    return (
      <div role="alert" className="alert alert-soft alert-warning alert-vertical items-start gap-2">
        <span className="font-semibold">Configuración de acceso pendiente</span>
        <span className="text-sm text-base-content/75">
          Define{" "}
          <code className="rounded-field bg-base-200 px-1.5 py-0.5 font-mono text-xs">
            NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY
          </code>{" "}
          en tu archivo <code className="font-mono text-xs">.env.local</code> y
          reinicia el servidor para habilitar el ingreso por correo.
        </span>
      </div>
    );
  }

  if (configStatus === "loading") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-32 items-center justify-center gap-3 rounded-field border border-base-300 bg-base-200 p-6"
      >
        <span
          className="loading loading-spinner loading-md text-primary"
          aria-hidden="true"
        />
        <span className="text-sm text-base-content/70">
          Cargando opciones de acceso...
        </span>
      </div>
    );
  }

  if (configStatus === "error") {
    return (
      <div role="alert" className="alert alert-soft alert-error alert-vertical items-start gap-3">
        <span className="font-semibold">No se pudo conectar con Pollar</span>
        <span className="text-sm text-base-content/75">
          Verifica tu conexión o la clave pública configurada e inténtalo de
          nuevo.
        </span>
        <button
          type="button"
          onClick={retryConfig}
          className="btn btn-outline min-h-11 border-base-300 text-sm"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-32 items-center justify-center gap-3 rounded-field border border-success/30 bg-success/10 p-6"
      >
        <span
          className="loading loading-spinner loading-md text-success"
          aria-hidden="true"
        />
        <span className="text-sm font-medium text-base-content">
          Acceso verificado. Preparando tu panel...
        </span>
      </div>
    );
  }

  // Los errores de un intento con billetera se muestran junto a esos botones,
  // no dentro del formulario de correo.
  const emailError =
    lastLoginProvider && lastLoginProvider !== "email" ? null : errorMessage;
  const displayedError = localError ?? emailError;

  return (
    <div className="space-y-5">
      <ol className="flex items-center gap-2 text-xs" aria-label="Pasos de acceso">
        <li
          className={`flex items-center gap-1.5 ${isAwaitingCode ? "text-base-content/55" : "font-semibold text-primary"}`}
          aria-current={isAwaitingCode ? undefined : "step"}
        >
          <span className="flex size-5 items-center justify-center rounded-full border border-current tabular">
            {isAwaitingCode ? "✓" : "1"}
          </span>
          Correo
        </li>
        <li aria-hidden="true" className="h-px w-6 bg-base-300" />
        <li
          className={`flex items-center gap-1.5 ${isAwaitingCode ? "font-semibold text-primary" : "text-base-content/55"}`}
          aria-current={isAwaitingCode ? "step" : undefined}
        >
          <span className="flex size-5 items-center justify-center rounded-full border border-current tabular">
            2
          </span>
          Código
        </li>
      </ol>

      {displayedError && (
        <div id={errorId} role="alert" className="alert alert-soft alert-error">
          <span>{displayedError}</span>
        </div>
      )}

      {!isAwaitingCode ? (
        <form onSubmit={handleSendCode} noValidate className="space-y-5">
          <div className="form-control w-full">
            <label
              htmlFor="arka-email-input"
              className="label pb-1.5 text-sm font-medium"
            >
              Correo electrónico
            </label>
            <input
              ref={emailRef}
              id="arka-email-input"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              disabled={isSending}
              value={emailInput}
              aria-invalid={displayedError !== null}
              aria-describedby={displayedError ? errorId : "email-hint"}
              onChange={(event) => {
                setEmailInput(event.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="nombre@ejemplo.com"
              className="input input-bordered min-h-11 w-full"
            />
            <p id="email-hint" className="mt-1.5 text-xs text-base-content/60">
              Te enviaremos un código de un solo uso. No necesitas contraseña.
            </p>
          </div>

          <button
            type="submit"
            disabled={isSending}
            className="btn btn-primary min-h-12 w-full text-sm font-semibold"
          >
            {isSending ? (
              <>
                <Spinner />
                Enviando código...
              </>
            ) : (
              "Continuar con correo"
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyCode} noValidate className="space-y-5">
          <p className="text-sm text-base-content/75">
            Enviamos un código de {OTP_LENGTH} dígitos a{" "}
            <strong className="font-semibold break-all text-base-content">
              {targetEmail}
            </strong>
            . Si no lo ves, revisa tu carpeta de spam.
          </p>

          {resendNotice && !displayedError && (
            <div role="status" aria-live="polite" className="alert alert-soft alert-success text-sm">
              <span>{resendNotice}</span>
            </div>
          )}

          <div className="form-control w-full">
            <label
              htmlFor="arka-otp-input"
              className="label pb-1.5 text-sm font-medium"
            >
              Código de verificación
            </label>
            <input
              ref={codeRef}
              id="arka-otp-input"
              name="code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={OTP_LENGTH}
              autoComplete="one-time-code"
              required
              disabled={isVerifying}
              value={codeInput}
              aria-invalid={displayedError !== null}
              aria-describedby={displayedError ? errorId : undefined}
              onChange={(event) => handleCodeChange(event.target.value)}
              placeholder={"•".repeat(OTP_LENGTH)}
              className="input input-bordered min-h-14 w-full text-center font-mono text-2xl tracking-[0.5em] tabular"
            />
          </div>

          <button
            type="submit"
            disabled={isVerifying}
            className="btn btn-primary min-h-12 w-full text-sm font-semibold"
          >
            {isVerifying ? (
              <>
                <Spinner />
                Verificando...
              </>
            ) : (
              "Verificar e ingresar"
            )}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <button
              type="button"
              disabled={isVerifying}
              onClick={handleReset}
              className="font-semibold text-base-content/70 underline decoration-base-300 underline-offset-4 hover:text-base-content disabled:opacity-50"
            >
              ← Usar otro correo
            </button>
            <button
              type="button"
              disabled={isVerifying || cooldown > 0}
              onClick={handleResend}
              className="font-semibold text-primary underline decoration-base-300 underline-offset-4 disabled:text-base-content/50 disabled:no-underline"
            >
              {cooldown > 0
                ? `Reenviar código en ${cooldown}s`
                : "Reenviar código"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

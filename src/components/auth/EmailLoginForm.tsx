"use client";

import { useState, type FormEvent } from "react";
import { useArkaAuth } from "@/hooks/useArkaAuth";
import {
  validateEmail,
  validateEmailCode,
} from "@/lib/auth/email-validation";

export function EmailLoginForm() {
  const {
    configured,
    configStatus,
    phase,
    pendingEmail,
    errorMessage,
    sendEmailCode,
    verifyEmailCode,
    cancelLogin,
    retryConfig,
  } = useArkaAuth();

  const [emailInput, setEmailInput] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const isAwaitingCode = phase === "awaiting_code" || phase === "verifying";
  const isSending = phase === "sending";
  const isVerifying = phase === "verifying";
  const errorId = isAwaitingCode ? "otp-error" : "email-error";

  const handleSendCode = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateEmail(emailInput);
    if (!validation.valid) {
      setLocalError(validation.error);
      return;
    }
    setLocalError(null);
    sendEmailCode(emailInput.trim());
  };

  const handleVerifyCode = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateEmailCode(codeInput);
    if (!validation.valid) {
      setLocalError(validation.error);
      return;
    }
    setLocalError(null);
    verifyEmailCode(codeInput.trim());
  };

  const handleReset = () => {
    setLocalError(null);
    setCodeInput("");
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

  const displayedError = localError ?? errorMessage;

  return (
    <div className="space-y-5">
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
              id="arka-email-input"
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={isSending}
              value={emailInput}
              aria-invalid={displayedError !== null}
              aria-describedby={displayedError ? errorId : undefined}
              onChange={(event) => {
                setEmailInput(event.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="nombre@ejemplo.com"
              className="input input-bordered min-h-11 w-full"
            />
          </div>

          <button
            type="submit"
            disabled={isSending}
            className="btn btn-primary min-h-12 w-full text-sm font-semibold"
          >
            {isSending ? (
              <>
                <span
                  className="loading loading-spinner loading-sm"
                  aria-hidden="true"
                />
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
            Enviamos un código de verificación a{" "}
            <strong className="font-semibold">
              {pendingEmail ?? emailInput}
            </strong>
            .
          </p>

          <div className="form-control w-full">
            <label
              htmlFor="arka-otp-input"
              className="label pb-1.5 text-sm font-medium"
            >
              Código de verificación
            </label>
            <input
              id="arka-otp-input"
              name="code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              autoComplete="one-time-code"
              required
              disabled={isVerifying}
              value={codeInput}
              aria-invalid={displayedError !== null}
              aria-describedby={displayedError ? errorId : undefined}
              onChange={(event) => {
                setCodeInput(event.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="123456"
              className="input input-bordered min-h-11 w-full font-mono tracking-widest"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="submit"
              disabled={isVerifying}
              className="btn btn-primary min-h-11 flex-1 text-sm font-semibold"
            >
              {isVerifying ? (
                <>
                  <span
                    className="loading loading-spinner loading-sm"
                    aria-hidden="true"
                  />
                  Verificando...
                </>
              ) : (
                "Verificar e ingresar"
              )}
            </button>
            <button
              type="button"
              disabled={isVerifying}
              onClick={handleReset}
              className="btn btn-outline min-h-11 border-base-300 text-sm"
            >
              Cambiar correo
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

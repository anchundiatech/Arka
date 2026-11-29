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
      <div
        role="alert"
        className="rounded-lg border border-warning bg-base-100 p-4 text-sm text-base-content"
      >
        <p className="font-semibold text-warning">Configuración requerida</p>
        <p className="mt-1 text-slate-700">
          Define{" "}
          <code className="rounded bg-base-200 px-1.5 py-0.5 font-mono text-xs">
            Lo sentimos, verrifica tu conexión de red y vuelve a intentarlo.
          </code>{" "}
       
        </p>
      </div>
    );
  }

  if (configStatus === "loading") {
    return (
      <div className="flex min-h-32 items-center justify-center rounded-lg border border-base-300 bg-base-100 p-6">
        <span
          className="loading loading-spinner loading-md text-primary"
          aria-hidden="true"
        />
        <span className="ml-3 text-sm text-slate-700">
          Cargando opciones de acceso...
        </span>
      </div>
    );
  }

  if (configStatus === "error") {
    return (
      <div
        role="alert"
        className="rounded-lg border border-error bg-base-100 p-5 text-sm"
      >
        <p className="font-semibold text-error">
          No se pudo conectar con Pollar
        </p>
        <p className="mt-1 text-slate-700">
          Verifica tu conexión o la clave pública configurada e inténtalo de
          nuevo.
        </p>
        <button
          type="button"
          onClick={retryConfig}
          className="btn btn-outline mt-4 min-h-11 border-base-300 text-base-content"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const displayedError = localError ?? errorMessage;

  return (
    <div className="space-y-4">
      {displayedError && (
        <div
          role="alert"
          className="rounded-lg border border-error bg-red-50 p-3 text-sm text-error"
        >
          {displayedError}
        </div>
      )}

      {!isAwaitingCode ? (
        <form onSubmit={handleSendCode} noValidate className="space-y-4">
          <div className="form-control w-full">
            <label
              htmlFor="arka-email-input"
              className="label pb-1.5 text-sm font-medium text-base-content"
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
              onChange={(event) => {
                setEmailInput(event.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="nombre@ejemplo.com"
              className="input input-bordered min-h-11 w-full border-base-300 bg-base-100 text-base-content"
            />
          </div>

          <button
            type="submit"
            disabled={isSending}
            className="btn btn-primary min-h-11 w-full text-sm font-semibold"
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
        <form onSubmit={handleVerifyCode} noValidate className="space-y-4">
          <p className="text-sm text-slate-700">
            Enviamos un código de verificación a{" "}
            <strong className="font-semibold text-base-content">
              {pendingEmail ?? emailInput}
            </strong>
            .
          </p>

          <div className="form-control w-full">
            <label
              htmlFor="arka-otp-input"
              className="label pb-1.5 text-sm font-medium text-base-content"
            >
              Código de verificación
            </label>
            <input
              id="arka-otp-input"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              disabled={isVerifying}
              value={codeInput}
              onChange={(event) => {
                setCodeInput(event.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="123456"
              className="input input-bordered min-h-11 w-full border-base-300 bg-base-100 font-mono text-base tracking-widest text-base-content"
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
              className="btn btn-outline min-h-11 border-base-300 text-sm text-base-content"
            >
              Cambiar correo
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

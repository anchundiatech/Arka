import type { AuthErrorCode, AuthState } from "@pollar/core";

export type EmailLoginPhase =
  | "idle"
  | "sending"
  | "awaiting_code"
  | "verifying"
  | "authenticated"
  | "error";

/** Categoría del último método de login intentado, deducida solo del estado de error. */
export type LastLoginProvider = "email" | "wallet" | "oauth" | "passkey" | null;

/**
 * El estado "error" de Pollar trae `previousStep` (el paso que falló), que ya
 * identifica si el intento venía del formulario de correo, de una wallet, de
 * OAuth o de un passkey — no hace falta rastrear nada aparte para saberlo.
 * Devuelve `null` fuera del estado de error (nada que mostrar todavía) o si
 * `previousStep` no es reconocido.
 */
export function deriveLastLoginProvider(authState: AuthState): LastLoginProvider {
  if (authState.step !== "error") {
    return null;
  }
  switch (authState.previousStep) {
    case "entering_email":
    case "sending_email":
    case "entering_code":
    case "verifying_email_code":
    case "creating_session":
      return "email";
    case "connecting_wallet":
    case "signing_wallet_challenge":
    case "authenticating_wallet":
    case "wallet_not_installed":
      return "wallet";
    case "opening_oauth":
      return "oauth";
    case "creating_passkey":
    case "deploying_smart_account":
      return "passkey";
    default:
      return null;
  }
}

/**
 * Mapea los códigos de error del SDK de Pollar a mensajes claros en español.
 *
 * A propósito no recibe ni devuelve el texto que arma el SDK (en inglés,
 * p. ej. "Wallet connection failed"): cualquier código de error que todavía
 * no esté mapeado aquí abajo cae en un mensaje genérico en español, nunca en
 * el texto original del SDK.
 */
export function formatPollarAuthError(
  errorCode: AuthErrorCode | string | undefined,
): string {
  switch (errorCode) {
    case "EMAIL_CODE_INVALID":
      return "El código ingresado es incorrecto. Verifica e inténtalo de nuevo.";
    case "EMAIL_CODE_EXPIRED":
      return "El código de verificación expiró. Solicita un código nuevo.";
    case "EMAIL_SEND_FAILED":
      return "No se pudo enviar el código a tu correo. Revisa que esté bien escrito e inténtalo de nuevo.";
    case "EMAIL_VERIFY_FAILED":
      return "No se pudo verificar el código. Inténtalo de nuevo.";
    case "SESSION_CREATE_FAILED":
      return "No se pudo iniciar la sesión. Revisa tu conexión e inténtalo de nuevo.";
    case "SESSION_EXPIRED":
      return "Tu sesión expiró. Vuelve a ingresar.";
    case "SESSION_INVALID":
      return "Tu sesión ya no es válida. Vuelve a ingresar.";
    case "LOGIN_TIMEOUT":
      return "El inicio de sesión tardó demasiado. Inténtalo de nuevo.";
    case "AUTH_FAILED":
    case "EXTERNAL_AUTH_FAILED":
      return "No se pudo completar el inicio de sesión. Inténtalo de nuevo.";
    case "WALLET_CONNECT_FAILED":
      return "No se pudo conectar tu billetera digital. Verifica que esté desbloqueada y acepta la conexión desde ahí.";
    case "WALLET_AUTH_FAILED":
      return "Tu billetera rechazó o no pudo completar la firma de acceso. Inténtalo de nuevo.";
    case "WALLET_RESOLVER_TIMEOUT":
      return "No detectamos respuesta de tu billetera digital a tiempo. Revisa que esté desbloqueada e inténtalo de nuevo.";
    case "PASSKEY_FAILED":
      return "No se pudo completar la verificación con tu dispositivo. Inténtalo de nuevo.";
    case "TX_FAILED":
      return "La operación no se pudo confirmar. Inténtalo de nuevo.";
    case "UNEXPECTED_ERROR":
    default:
      return "Ocurrió un error inesperado. Inténtalo de nuevo en unos segundos.";
  }
}

/**
 * Traduce el estado de la máquina AuthState de Pollar a fases simples para la UI.
 */
export function deriveEmailLoginPhase(authState: AuthState): EmailLoginPhase {
  switch (authState.step) {
    case "creating_session":
    case "sending_email":
      return "sending";
    case "entering_code":
      return "awaiting_code";
    case "verifying_email_code":
    case "authenticating":
      return "verifying";
    case "authenticated":
      return "authenticated";
    case "error":
      return "error";
    default:
      return "idle";
  }
}

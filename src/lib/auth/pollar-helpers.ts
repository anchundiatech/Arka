import type { AuthErrorCode, AuthState } from "@pollar/core";

export type EmailLoginPhase =
  | "idle"
  | "sending"
  | "awaiting_code"
  | "verifying"
  | "authenticated"
  | "error";

/**
 * Mapea los códigos de error del SDK de Pollar a mensajes claros en español.
 */
export function formatPollarAuthError(
  errorCode: AuthErrorCode | string | undefined,
  fallbackMessage?: string,
): string {
  switch (errorCode) {
    case "EMAIL_CODE_INVALID":
      return "El código ingresado es incorrecto. Verifica e inténtalo de nuevo.";
    case "EMAIL_CODE_EXPIRED":
      return "El código de verificación expiró. Solicita un código nuevo.";
    case "SESSION_CREATE_FAILED":
      return "No se pudo iniciar la sesión con Pollar. Revisa tu conexión.";
    case "UNEXPECTED_ERROR":
      return "Ocurrió un error inesperado al autenticar tu correo.";
    default:
      return (
        fallbackMessage?.trim() ||
        "No fue posible completar el inicio de sesión por correo."
      );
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

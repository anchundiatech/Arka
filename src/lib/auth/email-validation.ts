const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_CODE_PATTERN = /^[0-9]{4,8}$/;

export interface ValidationResult {
  valid: boolean;
  error: string | null;
}

/**
 * Valida un correo electrónico antes de iniciar el flujo OTP con Pollar.
 */
export function validateEmail(email: string): ValidationResult {
  const trimmed = email.trim();
  if (trimmed.length === 0) {
    return { valid: false, error: "Ingresa tu correo electrónico." };
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return {
      valid: false,
      error: "Ingresa un correo electrónico con formato válido.",
    };
  }
  return { valid: true, error: null };
}

/**
 * Valida el código OTP enviado al correo del usuario.
 */
export function validateEmailCode(code: string): ValidationResult {
  const trimmed = code.trim();
  if (trimmed.length === 0) {
    return { valid: false, error: "Ingresa el código de verificación." };
  }
  if (!OTP_CODE_PATTERN.test(trimmed)) {
    return {
      valid: false,
      error: "El código debe contener entre 4 y 8 dígitos numéricos.",
    };
  }
  return { valid: true, error: null };
}

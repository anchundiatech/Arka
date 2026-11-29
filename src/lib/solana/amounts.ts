import { USDC_DECIMALS } from "@/lib/config/constants";

export const MAX_TOTAL_SHARES_BPS = 10_000;
const BPS_PER_PERCENT = 100;
const BASE_UNIT_SCALE = BigInt(10) ** BigInt(USDC_DECIMALS);

export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

/**
 * Convierte un monto decimal en texto (p. ej. "25.5") a unidades base de USDC (6 decimales)
 * usando aritmética exacta de BigInt sin redondeos de punto flotante.
 */
export function parseUsdcToBaseUnits(raw: string): ParseResult<bigint> {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: "Ingresa un monto en USDC." };
  }
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return {
      ok: false,
      error: "Ingresa un monto válido (solo números y punto decimal).",
    };
  }

  const [integerPart, fractionalPart = ""] = trimmed.split(".");
  if (fractionalPart.length > USDC_DECIMALS) {
    return {
      ok: false,
      error: `USDC admite como máximo ${USDC_DECIMALS} decimales.`,
    };
  }

  const paddedFraction = fractionalPart.padEnd(USDC_DECIMALS, "0");
  const baseUnits =
    BigInt(integerPart) * BASE_UNIT_SCALE + BigInt(paddedFraction || "0");

  if (baseUnits <= BigInt(0)) {
    return { ok: false, error: "El monto debe ser mayor a cero." };
  }

  return { ok: true, value: baseUnits };
}

/**
 * Formatea unidades base USDC (u64) a cadena legible con hasta 6 decimales.
 */
export function formatBaseUnitsToUsdc(
  rawAmount: bigint | number | string,
  minimumFractionDigits = 2,
): string {
  const amount =
    typeof rawAmount === "bigint" ? rawAmount : BigInt(rawAmount.toString());
  const negative = amount < BigInt(0);
  const abs = negative ? -amount : amount;

  const integerPart = abs / BASE_UNIT_SCALE;
  const fractionalRaw = (abs % BASE_UNIT_SCALE)
    .toString()
    .padStart(USDC_DECIMALS, "0");
  const trimmedFraction = fractionalRaw.replace(/0+$/, "");
  const displayFraction =
    trimmedFraction.length >= minimumFractionDigits
      ? trimmedFraction
      : fractionalRaw.slice(0, minimumFractionDigits);

  const formattedInt = integerPart.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const prefix = negative ? "-" : "";

  return displayFraction.length > 0
    ? `${prefix}${formattedInt}.${displayFraction}`
    : `${prefix}${formattedInt}`;
}

/**
 * Convierte un porcentaje (ej. "40" o "25.5") a basis points enteros (1..10000).
 */
export function parsePercentToBps(raw: string): ParseResult<number> {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: "Ingresa un porcentaje de participación." };
  }
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return {
      ok: false,
      error: "Ingresa un porcentaje válido con máximo 2 decimales (ej. 25 o 25.5).",
    };
  }

  const [whole, decimals = ""] = trimmed.split(".");
  const bps = Number(whole) * BPS_PER_PERCENT + Number(decimals.padEnd(2, "0"));

  if (!Number.isSafeInteger(bps) || bps <= 0) {
    return { ok: false, error: "La participación debe ser mayor a 0 %." };
  }
  if (bps > MAX_TOTAL_SHARES_BPS) {
    return { ok: false, error: "La participación no puede superar el 100 %." };
  }

  return { ok: true, value: bps };
}

/**
 * Verifica en cliente que la suma acumulada no exceda 100 % (10000 bps).
 */
export function validateShareCapacity(
  currentTotalBps: number,
  additionalBps: number,
): ParseResult<number> {
  if (additionalBps <= 0) {
    return { ok: false, error: "La participación debe ser mayor a 0 %." };
  }
  const nextTotal = currentTotalBps + additionalBps;
  if (nextTotal > MAX_TOTAL_SHARES_BPS) {
    const remaining = Math.max(0, MAX_TOTAL_SHARES_BPS - currentTotalBps);
    return {
      ok: false,
      error: `La suma supera el 100 %. Disponible restante: ${formatBpsAsPercent(remaining)}.`,
    };
  }
  return { ok: true, value: nextTotal };
}

export function formatBpsAsPercent(bps: number): string {
  const whole = Math.floor(bps / BPS_PER_PERCENT);
  const rem = bps % BPS_PER_PERCENT;
  if (rem === 0) {
    return `${whole}%`;
  }
  const decimalText = rem.toString().padStart(2, "0").replace(/0+$/, "");
  return `${whole}.${decimalText}%`;
}

/**
 * Estima en cliente el monto correspondiente a un beneficiario según el pool on-chain.
 */
export function calculateShareAmountBaseUnits(
  poolBaseUnits: bigint,
  shareBps: number,
): bigint {
  if (poolBaseUnits <= BigInt(0) || shareBps <= 0) {
    return BigInt(0);
  }
  return (poolBaseUnits * BigInt(shareBps)) / BigInt(MAX_TOTAL_SHARES_BPS);
}

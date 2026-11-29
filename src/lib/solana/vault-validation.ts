import { parseSolanaPublicKey } from "./signer";
import {
  parsePercentToBps,
  parseUsdcToBaseUnits,
  validateShareCapacity,
  type ParseResult,
} from "./amounts";

export interface VaultCreationInput {
  alias?: string;
  vaultId: string;
  regionId: string;
  thresholdMm: string;
  windowDays: string;
}

export interface ValidatedVaultCreation {
  vaultId: bigint;
  regionId: number;
  thresholdMm: number;
  windowDays: number;
}

export interface ValidatedBeneficiaryInput {
  walletAddress: string;
  shareBps: number;
}

function parsePositiveInteger(
  raw: string,
  label: string,
  max: number,
): ParseResult<number> {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      error: `${label} debe ser un número entero positivo.`,
    };
  }
  const value = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(value) || value <= 0) {
    return { ok: false, error: `${label} debe ser mayor a cero.` };
  }
  if (value > max) {
    return {
      ok: false,
      error: `${label} no puede superar ${max}.`,
    };
  }
  return { ok: true, value };
}

/**
 * Valida en cliente los parámetros para crear una bóveda (u64, u32, u16).
 */
export function validateVaultCreationInput(
  input: VaultCreationInput,
): ParseResult<ValidatedVaultCreation> {
  const idTrimmed = input.vaultId.trim();
  if (!/^\d+$/.test(idTrimmed)) {
    return {
      ok: false,
      error: "El identificador de la bóveda debe ser numérico.",
    };
  }
  const vaultId = BigInt(idTrimmed);
  if (vaultId <= BigInt(0) || vaultId > BigInt("18446744073709551615")) {
    return {
      ok: false,
      error: "El identificador de la bóveda debe ser mayor a cero.",
    };
  }

  const regionRes = parsePositiveInteger(
    input.regionId,
    "La región",
    4_294_967_295,
  );
  if (!regionRes.ok) {
    return regionRes;
  }

  const thresholdRes = parsePositiveInteger(
    input.thresholdMm,
    "El umbral de lluvia (mm)",
    100_000,
  );
  if (!thresholdRes.ok) {
    return thresholdRes;
  }

  const windowRes = parsePositiveInteger(
    input.windowDays,
    "La ventana de medición (días)",
    365,
  );
  if (!windowRes.ok) {
    return windowRes;
  }

  return {
    ok: true,
    value: {
      vaultId,
      regionId: regionRes.value,
      thresholdMm: thresholdRes.value,
      windowDays: windowRes.value,
    },
  };
}

/**
 * Valida la dirección Solana y el porcentaje de un nuevo beneficiario contra el cupo disponible.
 */
export function validateAddBeneficiaryInput(params: {
  walletInput: string;
  percentInput: string;
  currentTotalBps: number;
  existingWallets?: readonly string[];
}): ParseResult<ValidatedBeneficiaryInput> {
  const parsedKey = parseSolanaPublicKey(params.walletInput);
  if (!parsedKey) {
    return {
      ok: false,
      error: "Ingresa una dirección Solana válida en formato base58.",
    };
  }

  const normalizedAddress = parsedKey.toBase58();
  if (
    params.existingWallets?.some((address) => address === normalizedAddress)
  ) {
    return {
      ok: false,
      error: "Esta dirección ya está registrada como beneficiaria en la bóveda.",
    };
  }

  const percentRes = parsePercentToBps(params.percentInput);
  if (!percentRes.ok) {
    return percentRes;
  }

  const capacityRes = validateShareCapacity(
    params.currentTotalBps,
    percentRes.value,
  );
  if (!capacityRes.ok) {
    return capacityRes;
  }

  return {
    ok: true,
    value: {
      walletAddress: normalizedAddress,
      shareBps: percentRes.value,
    },
  };
}

/**
 * Valida un depósito USDC contra el formato decimal y el saldo disponible.
 */
export function validateDepositInput(
  amountInput: string,
  availableBalanceBaseUnits: bigint | null,
): ParseResult<bigint> {
  const parsed = parseUsdcToBaseUnits(amountInput);
  if (!parsed.ok) {
    return parsed;
  }
  if (
    availableBalanceBaseUnits !== null &&
    parsed.value > availableBalanceBaseUnits
  ) {
    return {
      ok: false,
      error: "El monto supera tu saldo USDC disponible en esta cuenta.",
    };
  }
  return parsed;
}

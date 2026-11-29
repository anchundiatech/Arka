import type { Idl } from "@coral-xyz/anchor";
import type { PublicKey } from "@solana/web3.js";
import rawIdlJson from "../../../idl.json";
import { sha256Utf8 } from "./sha256";

type LegacyIdlPrimitive =
  | "bool"
  | "u8"
  | "i8"
  | "u16"
  | "i16"
  | "u32"
  | "i32"
  | "u64"
  | "i64"
  | "u128"
  | "i128"
  | "bytes"
  | "string"
  | "publicKey";

type LegacyIdlType =
  | LegacyIdlPrimitive
  | { vec: LegacyIdlType }
  | { option: LegacyIdlType }
  | { defined: string }
  | { array: [LegacyIdlType, number] };

interface LegacyIdlField {
  name: string;
  type: LegacyIdlType;
}

interface LegacyIdlAccountItem {
  name: string;
  isMut: boolean;
  isSigner: boolean;
}

interface LegacyIdlInstruction {
  name: string;
  accounts: LegacyIdlAccountItem[];
  args: LegacyIdlField[];
}

interface LegacyIdlAccountDef {
  name: string;
  type: {
    kind: "struct";
    fields: LegacyIdlField[];
  };
}

interface LegacyIdlEnumType {
  name: string;
  type: {
    kind: "enum";
    variants: Array<{ name: string }>;
  };
}

interface LegacyIdlEvent {
  name: string;
  fields: Array<{
    name: string;
    type: LegacyIdlType;
    index: boolean;
  }>;
}

interface LegacyIdlError {
  code: number;
  name: string;
  msg: string;
}

interface LegacyArkaIdl {
  version: string;
  name: string;
  instructions: LegacyIdlInstruction[];
  accounts: LegacyIdlAccountDef[];
  types: LegacyIdlEnumType[];
  events: LegacyIdlEvent[];
  errors: LegacyIdlError[];
}

export const RAW_ARKA_IDL = rawIdlJson as LegacyArkaIdl;

export type VaultStatusKind = "active" | "triggered";

export interface ArkaVaultAccount {
  address: PublicKey;
  authority: PublicKey;
  mint: PublicKey;
  vaultToken: PublicKey;
  vaultId: bigint;
  totalDeposited: bigint;
  payoutPool: bigint;
  totalSharesBps: number;
  beneficiaryCount: number;
  claimedCount: number;
  status: VaultStatusKind;
  thresholdMm: number;
  windowDays: number;
  regionId: number;
  lastReadingMm: number;
  lastReadingAt: number;
  triggeredAt: number;
  bump: number;
}

export interface ArkaBeneficiaryAccount {
  address: PublicKey;
  vault: PublicKey;
  wallet: PublicKey;
  shareBps: number;
  claimed: boolean;
  bump: number;
}

export interface ArkaOrganizationAccount {
  address: PublicKey;
  wallet: PublicKey;
  active: boolean;
  bump: number;
}

export interface ArkaGlobalConfigAccount {
  address: PublicKey;
  admin: PublicKey;
  oracle: PublicKey;
  bump: number;
}

function toSnakeCase(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1_$2")
    .toLowerCase();
}

function computeDiscriminator(prefix: "global" | "account" | "event", name: string): number[] {
  return Array.from(sha256Utf8(`${prefix}:${name}`).subarray(0, 8));
}

type ModernIdlType = Idl["instructions"][number]["args"][number]["type"];

function mapLegacyType(type: LegacyIdlType): ModernIdlType {
  if (typeof type === "string") {
    return (type === "publicKey" ? "pubkey" : type) as ModernIdlType;
  }
  if ("vec" in type) {
    return { vec: mapLegacyType(type.vec) };
  }
  if ("option" in type) {
    return { option: mapLegacyType(type.option) };
  }
  if ("defined" in type) {
    return { defined: { name: type.defined } };
  }
  return { array: [mapLegacyType(type.array[0]), type.array[1]] };
}

/**
 * Convierte el IDL legacy (Anchor 0.1.0 en idl.json) al formato moderno de @coral-xyz/anchor 0.32.x.
 */
export function buildArkaAnchorIdl(programId: PublicKey): Idl {
  const accountTypeDefs = RAW_ARKA_IDL.accounts.map((account) => ({
    name: account.name,
    type: {
      kind: "struct" as const,
      fields: account.type.fields.map((field) => ({
        name: field.name,
        type: mapLegacyType(field.type),
      })),
    },
  }));

  const eventTypeDefs = RAW_ARKA_IDL.events.map((event) => ({
    name: event.name,
    type: {
      kind: "struct" as const,
      fields: event.fields.map((field) => ({
        name: field.name,
        type: mapLegacyType(field.type),
      })),
    },
  }));

  const enumTypeDefs = RAW_ARKA_IDL.types.map((typeDef) => ({
    name: typeDef.name,
    type: {
      kind: "enum" as const,
      variants: typeDef.type.variants.map((variant) => ({
        name: variant.name,
      })),
    },
  }));

  return {
    address: programId.toBase58(),
    metadata: {
      name: RAW_ARKA_IDL.name,
      version: RAW_ARKA_IDL.version,
      spec: "0.1.0",
    },
    instructions: RAW_ARKA_IDL.instructions.map((ix) => {
      const snakeName = toSnakeCase(ix.name);
      return {
        name: ix.name,
        discriminator: computeDiscriminator("global", snakeName),
        accounts: ix.accounts.map((acc) => ({
          name: acc.name,
          writable: acc.isMut,
          signer: acc.isSigner,
        })),
        args: ix.args.map((arg) => ({
          name: arg.name,
          type: mapLegacyType(arg.type),
        })),
      };
    }),
    accounts: RAW_ARKA_IDL.accounts.map((acc) => ({
      name: acc.name,
      discriminator: computeDiscriminator("account", acc.name),
    })),
    types: [...accountTypeDefs, ...eventTypeDefs, ...enumTypeDefs],
    events: RAW_ARKA_IDL.events.map((ev) => ({
      name: ev.name,
      discriminator: computeDiscriminator("event", ev.name),
    })),
    errors: RAW_ARKA_IDL.errors.map((err) => ({
      code: err.code,
      name: err.name,
      msg: err.msg,
    })),
  };
}

const ERROR_BY_CODE = new Map<number, string>(
  RAW_ARKA_IDL.errors.map((err) => [err.code, err.msg]),
);

const ERROR_BY_NAME = new Map<string, string>(
  RAW_ARKA_IDL.errors.map((err) => [err.name.toLowerCase(), err.msg]),
);

/**
 * Traduce errores del programa Anchor o del simulador RPC a mensajes claros en español.
 */
export function parseArkaProgramError(error: unknown): string {
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "Error desconocido al ejecutar la operación.";

  if (/user rejected/i.test(rawMessage) || /rejected the request/i.test(rawMessage)) {
    return "Cancelaste la operación. No se hizo ningún cambio.";
  }

  const hexCodeMatch = rawMessage.match(/custom program error:\s*0x([0-9a-f]+)/i);
  if (hexCodeMatch) {
    const code = Number.parseInt(hexCodeMatch[1], 16);
    const idlMsg = ERROR_BY_CODE.get(code);
    if (idlMsg) {
      return idlMsg;
    }
  }

  const anchorCodeMatch = rawMessage.match(/Error Number:\s*(\d+)/i);
  if (anchorCodeMatch) {
    const code = Number.parseInt(anchorCodeMatch[1], 10);
    const idlMsg = ERROR_BY_CODE.get(code);
    if (idlMsg) {
      return idlMsg;
    }
  }

  const anchorNameMatch = rawMessage.match(/Error Code:\s*([A-Za-z0-9_]+)/i);
  if (anchorNameMatch) {
    const idlMsg = ERROR_BY_NAME.get(anchorNameMatch[1].toLowerCase());
    if (idlMsg) {
      return idlMsg;
    }
  }

  for (const [name, msg] of ERROR_BY_NAME.entries()) {
    if (rawMessage.toLowerCase().includes(name)) {
      return msg;
    }
  }

  if (/insufficient funds|insufficient lamports/i.test(rawMessage)) {
    return "No hay saldo suficiente para completar la operación.";
  }

  if (/AccountNotInitialized/i.test(rawMessage)) {
    return "Falta preparar una cuenta para esta operación. Inténtalo de nuevo en unos segundos.";
  }

  return rawMessage;
}

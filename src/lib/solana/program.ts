import {
  BN,
  BorshCoder,
  utils,
  type Idl,
} from "@coral-xyz/anchor";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import {
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  type Connection,
} from "@solana/web3.js";
import {
  buildArkaAnchorIdl,
  type ArkaBeneficiaryAccount,
  type ArkaGlobalConfigAccount,
  type ArkaOrganizationAccount,
  type ArkaVaultAccount,
  type VaultStatusKind,
} from "./idl";
import {
  deriveBeneficiaryPda,
  deriveGlobalConfigPda,
  deriveOrganizationPda,
  deriveVaultPda,
  deriveVaultTokenPda,
} from "./pda";

export interface RegisterOrganizationParams {
  programId: PublicKey;
  admin: PublicKey;
  org: PublicKey;
}

export function buildRegisterOrganizationInstruction(
  params: RegisterOrganizationParams,
): {
  instruction: TransactionInstruction;
  organizationPda: PublicKey;
} {
  const coder = getArkaCoder(params.programId);
  const [configPda] = deriveGlobalConfigPda(params.programId);
  const [organizationPda] = deriveOrganizationPda(params.programId, params.org);

  const data = coder.instruction.encode("registerOrganization", {
    org: params.org,
  });

  const instruction = new TransactionInstruction({
    programId: params.programId,
    keys: [
      { pubkey: params.admin, isSigner: true, isWritable: true },
      { pubkey: configPda, isSigner: false, isWritable: false },
      { pubkey: organizationPda, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });

  return { instruction, organizationPda };
}

/**
 * Construye la transacción para autorizar una organización a crear bóvedas.
 * Solo la firma de la cuenta `admin` de GlobalConfig puede confirmarse en Devnet.
 */
export function createRegisterOrganizationTransaction(
  params: RegisterOrganizationParams,
): { transaction: Transaction; organizationPda: PublicKey } {
  const { instruction, organizationPda } =
    buildRegisterOrganizationInstruction(params);
  return { transaction: new Transaction().add(instruction), organizationPda };
}

export interface RevokeOrganizationParams {
  programId: PublicKey;
  admin: PublicKey;
  org: PublicKey;
}

export function buildRevokeOrganizationInstruction(
  params: RevokeOrganizationParams,
): {
  instruction: TransactionInstruction;
  organizationPda: PublicKey;
} {
  const coder = getArkaCoder(params.programId);
  const [configPda] = deriveGlobalConfigPda(params.programId);
  const [organizationPda] = deriveOrganizationPda(params.programId, params.org);

  const data = coder.instruction.encode("revokeOrganization", {});

  const instruction = new TransactionInstruction({
    programId: params.programId,
    keys: [
      { pubkey: params.admin, isSigner: true, isWritable: false },
      { pubkey: configPda, isSigner: false, isWritable: false },
      { pubkey: organizationPda, isSigner: false, isWritable: true },
    ],
    data,
  });

  return { instruction, organizationPda };
}

/**
 * Construye la transacción para revocar la autorización de una organización.
 * Solo la firma de la cuenta `admin` de GlobalConfig puede confirmarse en Devnet.
 */
export function createRevokeOrganizationTransaction(
  params: RevokeOrganizationParams,
): { transaction: Transaction; organizationPda: PublicKey } {
  const { instruction, organizationPda } =
    buildRevokeOrganizationInstruction(params);
  return { transaction: new Transaction().add(instruction), organizationPda };
}

interface RawDecodedVault {
  authority: PublicKey;
  mint: PublicKey;
  vaultToken: PublicKey;
  vaultId: BN;
  totalDeposited: BN;
  payoutPool: BN;
  totalSharesBps: number;
  beneficiaryCount: number;
  claimedCount: number;
  status: Record<string, unknown>;
  thresholdMm: number;
  windowDays: number;
  regionId: number;
  lastReadingMm: number;
  lastReadingAt: BN;
  triggeredAt: BN;
  bump: number;
}

interface RawDecodedBeneficiary {
  vault: PublicKey;
  wallet: PublicKey;
  shareBps: number;
  claimed: boolean;
  bump: number;
}

interface RawDecodedOrganization {
  wallet: PublicKey;
  active: boolean;
  bump: number;
}

interface RawDecodedGlobalConfig {
  admin: PublicKey;
  oracle: PublicKey;
  bump: number;
}

const coderCache = new Map<string, BorshCoder>();

export function getArkaCoder(programId: PublicKey): BorshCoder {
  const key = programId.toBase58();
  const cached = coderCache.get(key);
  if (cached) {
    return cached;
  }
  const modernIdl: Idl = buildArkaAnchorIdl(programId);
  const coder = new BorshCoder(modernIdl);
  coderCache.set(key, coder);
  return coder;
}

function parseVaultStatus(status: Record<string, unknown>): VaultStatusKind {
  if ("triggered" in status || "Triggered" in status) {
    return "triggered";
  }
  return "active";
}

function mapVaultAccount(
  address: PublicKey,
  decoded: RawDecodedVault,
): ArkaVaultAccount {
  return {
    address,
    authority: decoded.authority,
    mint: decoded.mint,
    vaultToken: decoded.vaultToken,
    vaultId: BigInt(decoded.vaultId.toString()),
    totalDeposited: BigInt(decoded.totalDeposited.toString()),
    payoutPool: BigInt(decoded.payoutPool.toString()),
    totalSharesBps: Number(decoded.totalSharesBps),
    beneficiaryCount: Number(decoded.beneficiaryCount),
    claimedCount: Number(decoded.claimedCount),
    status: parseVaultStatus(decoded.status),
    thresholdMm: Number(decoded.thresholdMm),
    windowDays: Number(decoded.windowDays),
    regionId: Number(decoded.regionId),
    lastReadingMm: Number(decoded.lastReadingMm),
    lastReadingAt: Number(decoded.lastReadingAt.toString()),
    triggeredAt: Number(decoded.triggeredAt.toString()),
    bump: Number(decoded.bump),
  };
}

function mapBeneficiaryAccount(
  address: PublicKey,
  decoded: RawDecodedBeneficiary,
): ArkaBeneficiaryAccount {
  return {
    address,
    vault: decoded.vault,
    wallet: decoded.wallet,
    shareBps: Number(decoded.shareBps),
    claimed: Boolean(decoded.claimed),
    bump: Number(decoded.bump),
  };
}

function mapOrganizationAccount(
  address: PublicKey,
  decoded: RawDecodedOrganization,
): ArkaOrganizationAccount {
  return {
    address,
    wallet: decoded.wallet,
    active: Boolean(decoded.active),
    bump: Number(decoded.bump),
  };
}

function mapGlobalConfigAccount(
  address: PublicKey,
  decoded: RawDecodedGlobalConfig,
): ArkaGlobalConfigAccount {
  return {
    address,
    admin: decoded.admin,
    oracle: decoded.oracle,
    bump: Number(decoded.bump),
  };
}

export interface InitializeVaultParams {
  programId: PublicKey;
  authority: PublicKey;
  mint: PublicKey;
  vaultId: bigint;
  thresholdMm: number;
  windowDays: number;
  regionId: number;
}

export function buildInitializeVaultInstruction(
  params: InitializeVaultParams,
): {
  instruction: TransactionInstruction;
  vaultPda: PublicKey;
  vaultTokenPda: PublicKey;
  organizationPda: PublicKey;
} {
  const coder = getArkaCoder(params.programId);
  const [organizationPda] = deriveOrganizationPda(
    params.programId,
    params.authority,
  );
  const [vaultPda] = deriveVaultPda(
    params.programId,
    params.authority,
    params.vaultId,
  );
  const [vaultTokenPda] = deriveVaultTokenPda(params.programId, vaultPda);

  const data = coder.instruction.encode("initializeVault", {
    vaultId: new BN(params.vaultId.toString()),
    thresholdMm: params.thresholdMm,
    windowDays: params.windowDays,
    regionId: params.regionId,
  });

  const instruction = new TransactionInstruction({
    programId: params.programId,
    keys: [
      { pubkey: params.authority, isSigner: true, isWritable: true },
      { pubkey: params.mint, isSigner: false, isWritable: false },
      { pubkey: organizationPda, isSigner: false, isWritable: false },
      { pubkey: vaultPda, isSigner: false, isWritable: true },
      { pubkey: vaultTokenPda, isSigner: false, isWritable: true },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });

  return { instruction, vaultPda, vaultTokenPda, organizationPda };
}

export interface DepositParams {
  programId: PublicKey;
  depositor: PublicKey;
  vaultPda: PublicKey;
  vaultTokenPda: PublicKey;
  depositorToken: PublicKey;
  amountBaseUnits: bigint;
}

export function buildDepositInstruction(
  params: DepositParams,
): TransactionInstruction {
  const coder = getArkaCoder(params.programId);
  const data = coder.instruction.encode("deposit", {
    amount: new BN(params.amountBaseUnits.toString()),
  });

  return new TransactionInstruction({
    programId: params.programId,
    keys: [
      { pubkey: params.depositor, isSigner: true, isWritable: false },
      { pubkey: params.vaultPda, isSigner: false, isWritable: true },
      { pubkey: params.vaultTokenPda, isSigner: false, isWritable: true },
      { pubkey: params.depositorToken, isSigner: false, isWritable: true },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    ],
    data,
  });
}

export interface AddBeneficiaryParams {
  programId: PublicKey;
  authority: PublicKey;
  vaultPda: PublicKey;
  beneficiaryWallet: PublicKey;
  shareBps: number;
}

export function buildAddBeneficiaryInstruction(
  params: AddBeneficiaryParams,
): {
  instruction: TransactionInstruction;
  beneficiaryPda: PublicKey;
} {
  const coder = getArkaCoder(params.programId);
  const [beneficiaryPda] = deriveBeneficiaryPda(
    params.programId,
    params.vaultPda,
    params.beneficiaryWallet,
  );

  const data = coder.instruction.encode("addBeneficiary", {
    wallet: params.beneficiaryWallet,
    shareBps: params.shareBps,
  });

  const instruction = new TransactionInstruction({
    programId: params.programId,
    keys: [
      { pubkey: params.authority, isSigner: true, isWritable: true },
      { pubkey: params.vaultPda, isSigner: false, isWritable: true },
      { pubkey: beneficiaryPda, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });

  return { instruction, beneficiaryPda };
}

export interface ClaimParams {
  programId: PublicKey;
  wallet: PublicKey;
  vaultPda: PublicKey;
  vaultTokenPda: PublicKey;
  walletToken: PublicKey;
}

export function buildClaimInstruction(
  params: ClaimParams,
): {
  instruction: TransactionInstruction;
  beneficiaryPda: PublicKey;
} {
  const coder = getArkaCoder(params.programId);
  const [beneficiaryPda] = deriveBeneficiaryPda(
    params.programId,
    params.vaultPda,
    params.wallet,
  );

  const data = coder.instruction.encode("claim", {});

  const instruction = new TransactionInstruction({
    programId: params.programId,
    keys: [
      { pubkey: params.wallet, isSigner: true, isWritable: false },
      { pubkey: params.vaultPda, isSigner: false, isWritable: true },
      { pubkey: beneficiaryPda, isSigner: false, isWritable: true },
      { pubkey: params.vaultTokenPda, isSigner: false, isWritable: true },
      { pubkey: params.walletToken, isSigner: false, isWritable: true },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    ],
    data,
  });

  return { instruction, beneficiaryPda };
}

export interface CloseVaultParams {
  programId: PublicKey;
  authority: PublicKey;
  vaultPda: PublicKey;
  vaultTokenPda: PublicKey;
  refundToken: PublicKey;
}

export function buildCloseVaultInstruction(
  params: CloseVaultParams,
): TransactionInstruction {
  const coder = getArkaCoder(params.programId);
  const data = coder.instruction.encode("closeVault", {});

  return new TransactionInstruction({
    programId: params.programId,
    keys: [
      { pubkey: params.authority, isSigner: true, isWritable: true },
      { pubkey: params.vaultPda, isSigner: false, isWritable: true },
      { pubkey: params.vaultTokenPda, isSigner: false, isWritable: true },
      { pubkey: params.refundToken, isSigner: false, isWritable: true },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    ],
    data,
  });
}

function encodeAccountMemcmp(
  programId: PublicKey,
  accountName: "Vault" | "Beneficiary" | "Organization" | "GlobalConfig",
): string {
  const coder = getArkaCoder(programId);
  const disc = coder.accounts.accountDiscriminator(accountName);
  return utils.bytes.bs58.encode(disc);
}

/**
 * Construye la transacción completa para inicializar una bóveda personal/organizacional.
 */
export function createInitializeVaultTransaction(
  params: InitializeVaultParams,
): {
  transaction: Transaction;
  vaultPda: PublicKey;
  vaultTokenPda: PublicKey;
  organizationPda: PublicKey;
} {
  const { instruction, vaultPda, vaultTokenPda, organizationPda } =
    buildInitializeVaultInstruction(params);
  const transaction = new Transaction().add(instruction);
  return { transaction, vaultPda, vaultTokenPda, organizationPda };
}

/**
 * Construye la transacción de depósito USDC validando la cuenta token del depositante.
 */
export async function createDepositTransaction(
  connection: Connection,
  params: {
    programId: PublicKey;
    depositor: PublicKey;
    vault: ArkaVaultAccount;
    amountBaseUnits: bigint;
  },
): Promise<Transaction> {
  const depositorToken = getAssociatedTokenAddressSync(
    params.vault.mint,
    params.depositor,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );

  const tokenAccountInfo = await connection.getAccountInfo(
    depositorToken,
    "confirmed",
  );
  if (!tokenAccountInfo) {
    throw new Error(
      "Tu cuenta todavía no tiene saldo para aportar.",
    );
  }

  const instruction = buildDepositInstruction({
    programId: params.programId,
    depositor: params.depositor,
    vaultPda: params.vault.address,
    vaultTokenPda: params.vault.vaultToken,
    depositorToken,
    amountBaseUnits: params.amountBaseUnits,
  });

  return new Transaction().add(instruction);
}

/**
 * Construye la transacción para registrar un beneficiario y su porcentaje (en bps).
 */
export function createAddBeneficiaryTransaction(params: AddBeneficiaryParams): {
  transaction: Transaction;
  beneficiaryPda: PublicKey;
} {
  const { instruction, beneficiaryPda } =
    buildAddBeneficiaryInstruction(params);
  return { transaction: new Transaction().add(instruction), beneficiaryPda };
}

/**
 * Construye la transacción de cobro para un beneficiario, creando su ATA USDC si aún no existe.
 */
export async function createClaimTransaction(
  connection: Connection,
  params: {
    programId: PublicKey;
    beneficiaryWallet: PublicKey;
    vault: ArkaVaultAccount;
  },
): Promise<{
  transaction: Transaction;
  beneficiaryPda: PublicKey;
  walletToken: PublicKey;
}> {
  const walletToken = getAssociatedTokenAddressSync(
    params.vault.mint,
    params.beneficiaryWallet,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );

  const transaction = new Transaction();
  const existingAta = await connection.getAccountInfo(walletToken, "confirmed");
  if (!existingAta) {
    transaction.add(
      createAssociatedTokenAccountIdempotentInstruction(
        params.beneficiaryWallet,
        walletToken,
        params.beneficiaryWallet,
        params.vault.mint,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID,
      ),
    );
  }

  const { instruction, beneficiaryPda } = buildClaimInstruction({
    programId: params.programId,
    wallet: params.beneficiaryWallet,
    vaultPda: params.vault.address,
    vaultTokenPda: params.vault.vaultToken,
    walletToken,
  });

  transaction.add(instruction);
  return { transaction, beneficiaryPda, walletToken };
}

/**
 * Construye la transacción de cierre/cancelación de bóveda devolviendo el saldo al authority.
 */
export async function createCloseVaultTransaction(
  connection: Connection,
  params: {
    programId: PublicKey;
    authority: PublicKey;
    vault: ArkaVaultAccount;
  },
): Promise<Transaction> {
  const refundToken = getAssociatedTokenAddressSync(
    params.vault.mint,
    params.authority,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );

  const transaction = new Transaction();
  const existingAta = await connection.getAccountInfo(refundToken, "confirmed");
  if (!existingAta) {
    transaction.add(
      createAssociatedTokenAccountIdempotentInstruction(
        params.authority,
        refundToken,
        params.authority,
        params.vault.mint,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID,
      ),
    );
  }

  transaction.add(
    buildCloseVaultInstruction({
      programId: params.programId,
      authority: params.authority,
      vaultPda: params.vault.address,
      vaultTokenPda: params.vault.vaultToken,
      refundToken,
    }),
  );

  return transaction;
}

/**
 * Decodifica una cuenta esperando un tipo específico, pero trata un
 * discriminador equivocado como "no es una cuenta de este tipo" (null) en
 * vez de dejar escapar el error interno de Anchor ("Invalid account
 * discriminator"). Pasa esto a cualquier dirección que no sea realmente la
 * cuenta esperada -una PDA sin inicializar con datos de otra cuenta, una
 * dirección cualquiera pegada por error en un formulario- y antes se veía
 * como un error críptico en la UI en vez de simplemente "no encontrado".
 */
function decodeAccountOrNull<T>(
  coder: BorshCoder,
  accountName: "Vault" | "Beneficiary" | "Organization" | "GlobalConfig",
  data: Buffer,
): T | null {
  try {
    return coder.accounts.decode<T>(accountName, data);
  } catch {
    return null;
  }
}

export async function fetchGlobalConfig(
  connection: Connection,
  programId: PublicKey,
): Promise<ArkaGlobalConfigAccount | null> {
  const [configPda] = deriveGlobalConfigPda(programId);
  const info = await connection.getAccountInfo(configPda, "confirmed");
  if (!info) {
    return null;
  }
  const coder = getArkaCoder(programId);
  const decoded = decodeAccountOrNull<RawDecodedGlobalConfig>(
    coder,
    "GlobalConfig",
    info.data,
  );
  return decoded ? mapGlobalConfigAccount(configPda, decoded) : null;
}

export async function fetchOrganization(
  connection: Connection,
  programId: PublicKey,
  orgWallet: PublicKey,
): Promise<ArkaOrganizationAccount | null> {
  const [organizationPda] = deriveOrganizationPda(programId, orgWallet);
  const info = await connection.getAccountInfo(organizationPda, "confirmed");
  if (!info) {
    return null;
  }
  const coder = getArkaCoder(programId);
  const decoded = decodeAccountOrNull<RawDecodedOrganization>(
    coder,
    "Organization",
    info.data,
  );
  return decoded ? mapOrganizationAccount(organizationPda, decoded) : null;
}

export async function fetchVaultByAddress(
  connection: Connection,
  programId: PublicKey,
  vaultAddress: PublicKey,
): Promise<ArkaVaultAccount | null> {
  const info = await connection.getAccountInfo(vaultAddress, "confirmed");
  if (!info) {
    return null;
  }
  const coder = getArkaCoder(programId);
  const decoded = decodeAccountOrNull<RawDecodedVault>(
    coder,
    "Vault",
    info.data,
  );
  return decoded ? mapVaultAccount(vaultAddress, decoded) : null;
}

export async function fetchVaultsByAuthority(
  connection: Connection,
  programId: PublicKey,
  authority: PublicKey,
): Promise<ArkaVaultAccount[]> {
  const discBase58 = encodeAccountMemcmp(programId, "Vault");
  const accounts = await connection.getProgramAccounts(programId, {
    commitment: "confirmed",
    filters: [
      { memcmp: { offset: 0, bytes: discBase58 } },
      { memcmp: { offset: 8, bytes: authority.toBase58() } },
    ],
  });

  const coder = getArkaCoder(programId);
  return accounts
    .map((item) =>
      mapVaultAccount(
        item.pubkey,
        coder.accounts.decode<RawDecodedVault>("Vault", item.account.data),
      ),
    )
    .sort((a, b) => (b.vaultId > a.vaultId ? 1 : b.vaultId < a.vaultId ? -1 : 0));
}

export async function fetchAllVaults(
  connection: Connection,
  programId: PublicKey,
): Promise<ArkaVaultAccount[]> {
  const discBase58 = encodeAccountMemcmp(programId, "Vault");
  const accounts = await connection.getProgramAccounts(programId, {
    commitment: "confirmed",
    filters: [{ memcmp: { offset: 0, bytes: discBase58 } }],
  });

  const coder = getArkaCoder(programId);
  return accounts
    .map((item) =>
      mapVaultAccount(
        item.pubkey,
        coder.accounts.decode<RawDecodedVault>("Vault", item.account.data),
      ),
    )
    .sort((a, b) => (b.vaultId > a.vaultId ? 1 : b.vaultId < a.vaultId ? -1 : 0));
}

export async function fetchBeneficiariesForVault(
  connection: Connection,
  programId: PublicKey,
  vaultAddress: PublicKey,
): Promise<ArkaBeneficiaryAccount[]> {
  const discBase58 = encodeAccountMemcmp(programId, "Beneficiary");
  const accounts = await connection.getProgramAccounts(programId, {
    commitment: "confirmed",
    filters: [
      { memcmp: { offset: 0, bytes: discBase58 } },
      { memcmp: { offset: 8, bytes: vaultAddress.toBase58() } },
    ],
  });

  const coder = getArkaCoder(programId);
  return accounts
    .map((item) =>
      mapBeneficiaryAccount(
        item.pubkey,
        coder.accounts.decode<RawDecodedBeneficiary>(
          "Beneficiary",
          item.account.data,
        ),
      ),
    )
    .sort((a, b) => b.shareBps - a.shareBps);
}

export async function fetchBeneficiariesByWallet(
  connection: Connection,
  programId: PublicKey,
  beneficiaryWallet: PublicKey,
): Promise<ArkaBeneficiaryAccount[]> {
  const discBase58 = encodeAccountMemcmp(programId, "Beneficiary");
  const accounts = await connection.getProgramAccounts(programId, {
    commitment: "confirmed",
    filters: [
      { memcmp: { offset: 0, bytes: discBase58 } },
      { memcmp: { offset: 40, bytes: beneficiaryWallet.toBase58() } },
    ],
  });

  const coder = getArkaCoder(programId);
  return accounts.map((item) =>
    mapBeneficiaryAccount(
      item.pubkey,
      coder.accounts.decode<RawDecodedBeneficiary>(
        "Beneficiary",
        item.account.data,
      ),
    ),
  );
}

/**
 * Consulta el saldo real en unidades base de una cuenta SPL Token (fuente de verdad on-chain).
 */
export async function fetchTokenAccountBaseUnits(
  connection: Connection,
  tokenAccount: PublicKey,
): Promise<bigint | null> {
  const info = await connection.getAccountInfo(tokenAccount, "confirmed");
  if (!info) {
    return null;
  }
  const response = await connection.getTokenAccountBalance(
    tokenAccount,
    "confirmed",
  );
  return BigInt(response.value.amount);
}

/**
 * Consulta el saldo USDC (ATA) de una wallet para el mint indicado; devuelve 0n si no existe ATA.
 */
export async function fetchWalletUsdcBaseUnits(
  connection: Connection,
  owner: PublicKey,
  mint: PublicKey,
): Promise<{ ata: PublicKey; exists: boolean; balanceBaseUnits: bigint }> {
  const ata = getAssociatedTokenAddressSync(
    mint,
    owner,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );
  const balance = await fetchTokenAccountBaseUnits(connection, ata);
  if (balance === null) {
    return { ata, exists: false, balanceBaseUnits: BigInt(0) };
  }
  return { ata, exists: true, balanceBaseUnits: balance };
}

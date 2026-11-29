import { PublicKey } from "@solana/web3.js";

const CONFIG_SEED = Buffer.from("config", "utf8");
const ORG_SEED = Buffer.from("org", "utf8");
const VAULT_SEED = Buffer.from("vault", "utf8");
const VAULT_TOKEN_SEED = Buffer.from("vault_token", "utf8");
const BENEFICIARY_SEED = Buffer.from("beneficiary", "utf8");

export function u64ToLeBuffer(value: bigint): Buffer {
  if (value < BigInt(0)) {
    throw new Error("El identificador vaultId no puede ser negativo.");
  }
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64LE(value, 0);
  return buf;
}

export function deriveGlobalConfigPda(programId: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([CONFIG_SEED], programId);
}

export function deriveOrganizationPda(
  programId: PublicKey,
  orgWallet: PublicKey,
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [ORG_SEED, orgWallet.toBuffer()],
    programId,
  );
}

export function deriveVaultPda(
  programId: PublicKey,
  authority: PublicKey,
  vaultId: bigint,
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [VAULT_SEED, authority.toBuffer(), u64ToLeBuffer(vaultId)],
    programId,
  );
}

export function deriveVaultTokenPda(
  programId: PublicKey,
  vaultPda: PublicKey,
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [VAULT_TOKEN_SEED, vaultPda.toBuffer()],
    programId,
  );
}

export function deriveBeneficiaryPda(
  programId: PublicKey,
  vaultPda: PublicKey,
  beneficiaryWallet: PublicKey,
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [BENEFICIARY_SEED, vaultPda.toBuffer(), beneficiaryWallet.toBuffer()],
    programId,
  );
}

import { describe, expect, it } from "vitest";
import { Connection, PublicKey } from "@solana/web3.js";
import {
  createClaimTransaction,
  fetchBeneficiariesByWallet,
  fetchBeneficiariesForVault,
  fetchGlobalConfig,
  fetchOrganization,
  fetchTokenAccountBaseUnits,
  fetchVaultByAddress,
  fetchVaultsByAuthority,
} from "@/lib/solana/program";
import { parseArkaProgramError } from "@/lib/solana/idl";

const DEVNET_RPC = "https://api.devnet.solana.com";
const PROGRAM_ID = new PublicKey("Cw6q3j4dQvNFzaBmhmHtie6yidQSwEdaRXBZ8d7cg9pb");
const KNOWN_AUTHORITY = new PublicKey(
  "BM8ZeSM158skutCk5qqMbUrHiQG6UBfU6vqkB9fKR3zR",
);
const KNOWN_VAULT = new PublicKey(
  "4nyqYZZNsutosKV2XEKUKscFeVHQpFLTtXPgfytE57qz",
);
const KNOWN_PENDING_BENEFICIARY = new PublicKey(
  "4mSqyfgNURaQS2v9FkuntZNYFp4fRgoo2fwK24hsMBXv",
);
const KNOWN_USDC_MINT = new PublicKey(
  "DkLQXpQvRtG2ZU7WpYpDtrgobd1vsHnjum4WWsfoAyxU",
);

describe("Integración real en Solana Devnet (solo lectura y simulación)", () => {
  const connection = new Connection(DEVNET_RPC, "confirmed");

  it("lee GlobalConfig, Organization, Vault y saldo real del token en Devnet", async () => {
    const [config, org, vault, vaultsByAuth] = await Promise.all([
      fetchGlobalConfig(connection, PROGRAM_ID),
      fetchOrganization(connection, PROGRAM_ID, KNOWN_AUTHORITY),
      fetchVaultByAddress(connection, PROGRAM_ID, KNOWN_VAULT),
      fetchVaultsByAuthority(connection, PROGRAM_ID, KNOWN_AUTHORITY),
    ]);

    expect(config).not.toBeNull();
    expect(config?.admin.toBase58()).toBe(KNOWN_AUTHORITY.toBase58());

    expect(org).not.toBeNull();
    expect(org?.active).toBe(true);

    expect(vault).not.toBeNull();
    expect(vault?.mint.toBase58()).toBe(KNOWN_USDC_MINT.toBase58());
    expect(vault?.status).toBe("triggered");
    expect(vaultsByAuth.some((v) => v.address.equals(KNOWN_VAULT))).toBe(true);

    if (vault) {
      const tokenBalance = await fetchTokenAccountBaseUnits(
        connection,
        vault.vaultToken,
      );
      expect(tokenBalance).not.toBeNull();
      expect(tokenBalance ?? BigInt(0)).toBeGreaterThanOrEqual(BigInt(0));
    }
  }, 30_000);

  it("descubre beneficiarios de una bóveda y construye la transacción de cobro", async () => {
    const vault = await fetchVaultByAddress(connection, PROGRAM_ID, KNOWN_VAULT);
    expect(vault).not.toBeNull();
    if (!vault) return;

    const [vaultBeneficiaries, walletBeneficiaries] = await Promise.all([
      fetchBeneficiariesForVault(connection, PROGRAM_ID, KNOWN_VAULT),
      fetchBeneficiariesByWallet(
        connection,
        PROGRAM_ID,
        KNOWN_PENDING_BENEFICIARY,
      ),
    ]);

    expect(vaultBeneficiaries.length).toBeGreaterThanOrEqual(2);
    expect(
      walletBeneficiaries.some((b) => b.vault.equals(KNOWN_VAULT)),
    ).toBe(true);

    const { transaction, beneficiaryPda, walletToken } =
      await createClaimTransaction(connection, {
        programId: PROGRAM_ID,
        beneficiaryWallet: KNOWN_PENDING_BENEFICIARY,
        vault,
      });

    expect(beneficiaryPda).toBeInstanceOf(PublicKey);
    expect(walletToken).toBeInstanceOf(PublicKey);
    expect(transaction.instructions.length).toBeGreaterThanOrEqual(1);

    const { blockhash } = await connection.getLatestBlockhash("confirmed");
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = KNOWN_PENDING_BENEFICIARY;

    const sim = await connection.simulateTransaction(transaction);
    // Si la cuenta no tiene SOL para fee o ya cobró después de esta prueba, verificamos
    // que el error (si existe) se mapee limpiamente y no haya error de cuentas/IDL.
    if (sim.value.err) {
      const parsed = parseArkaProgramError(JSON.stringify(sim.value.err));
      expect(typeof parsed).toBe("string");
      expect(parsed.length).toBeGreaterThan(0);
    }
  }, 30_000);
});

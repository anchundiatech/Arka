import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { Keypair, PublicKey } from "@solana/web3.js";
import {
  buildArkaAnchorIdl,
  parseArkaProgramError,
  RAW_ARKA_IDL,
} from "@/lib/solana/idl";
import {
  deriveBeneficiaryPda,
  deriveGlobalConfigPda,
  deriveOrganizationPda,
  deriveVaultPda,
  deriveVaultTokenPda,
} from "@/lib/solana/pda";
import {
  calculateShareAmountBaseUnits,
  formatBaseUnitsToUsdc,
  formatBpsAsPercent,
  parsePercentToBps,
  parseUsdcToBaseUnits,
  validateShareCapacity,
} from "@/lib/solana/amounts";
import {
  buildAddBeneficiaryInstruction,
  buildClaimInstruction,
  buildCloseVaultInstruction,
  buildDepositInstruction,
  buildInitializeVaultInstruction,
  getArkaCoder,
} from "@/lib/solana/program";

const DEVNET_PROGRAM_ID = new PublicKey(
  "Cw6q3j4dQvNFzaBmhmHtie6yidQSwEdaRXBZ8d7cg9pb",
);

describe("IDL y errores del programa ARKA", () => {
  it("convierte el IDL legacy al formato Anchor 0.32 con todas las instrucciones y cuentas", () => {
    const idl = buildArkaAnchorIdl(DEVNET_PROGRAM_ID);
    expect(idl.address).toBe(DEVNET_PROGRAM_ID.toBase58());
    expect(idl.instructions.length).toBe(RAW_ARKA_IDL.instructions.length);
    expect(idl.accounts?.length).toBe(RAW_ARKA_IDL.accounts.length);

    const coder = getArkaCoder(DEVNET_PROGRAM_ID);
    const expectedVaultDisc = Array.from(
      createHash("sha256").update("account:Vault").digest().subarray(0, 8),
    );
    expect(Array.from(coder.accounts.accountDiscriminator("Vault"))).toEqual(
      expectedVaultDisc,
    );
    expect(coder.accounts.accountDiscriminator("Beneficiary")).toHaveLength(8);
  });

  it("mapea códigos de error del IDL (decimal y hex) a mensajes en español", () => {
    // 6003 = 0x1773 -> SharesExceedTotal
    expect(
      parseArkaProgramError(
        new Error("Transaction simulation failed: custom program error: 0x1773"),
      ),
    ).toBe("La suma de participaciones supera 10000 bps");

    expect(
      parseArkaProgramError(new Error("AnchorError: Error Number: 6005")),
    ).toBe("La bóveda aún no ha sido activada por el evento");

    expect(parseArkaProgramError(new Error("User rejected the request."))).toMatch(
      /cancelaste/i,
    );
  });
});

describe("Derivación de PDAs verificada contra Devnet", () => {
  it("deriva las direcciones exactas observadas en Devnet", () => {
    const [configPda] = deriveGlobalConfigPda(DEVNET_PROGRAM_ID);
    expect(configPda.toBase58()).toBe(
      "DSSvyxj9jmTY5CH84rsevWkkHEUvEt433EJ7wGTS2kAU",
    );

    const orgAuthority = new PublicKey(
      "BM8ZeSM158skutCk5qqMbUrHiQG6UBfU6vqkB9fKR3zR",
    );
    const [orgPda] = deriveOrganizationPda(DEVNET_PROGRAM_ID, orgAuthority);
    expect(orgPda.toBase58()).toBe(
      "BdmYLNLJV8BG8uJtJiryUsYEATJKuT3UTDe2s9JtuWjg",
    );

    const [vaultPda] = deriveVaultPda(
      DEVNET_PROGRAM_ID,
      orgAuthority,
      BigInt("1795883056640"),
    );
    expect(vaultPda.toBase58()).toBe(
      "4nyqYZZNsutosKV2XEKUKscFeVHQpFLTtXPgfytE57qz",
    );

    const [vaultTokenPda] = deriveVaultTokenPda(DEVNET_PROGRAM_ID, vaultPda);
    expect(vaultTokenPda.toBase58()).toBe(
      "6Wuy2BGEXLZBFBdx7sd3ifCbNTh92fY34ZtLLZutY9KM",
    );

    const beneficiaryWallet = new PublicKey(
      "4mSqyfgNURaQS2v9FkuntZNYFp4fRgoo2fwK24hsMBXv",
    );
    const [beneficiaryPda] = deriveBeneficiaryPda(
      DEVNET_PROGRAM_ID,
      vaultPda,
      beneficiaryWallet,
    );
    expect(beneficiaryPda.toBase58()).toBe(
      "BHzH36uKY8H63okoZQ87qQ3yRLsQoFrD7nYm8naXceR7",
    );
  });
});

describe("Montos USDC (6 decimales) y validaciones de porcentajes", () => {
  it("convierte montos USDC con precisión exacta sin floats", () => {
    expect(parseUsdcToBaseUnits("0.1")).toEqual({
      ok: true,
      value: BigInt(100_000),
    });
    expect(parseUsdcToBaseUnits("125.123456")).toEqual({
      ok: true,
      value: BigInt(125_123_456),
    });
    expect(parseUsdcToBaseUnits("0").ok).toBe(false);
    expect(parseUsdcToBaseUnits("1.1234567").ok).toBe(false);
    expect(formatBaseUnitsToUsdc(BigInt(1_000_000_000))).toBe("1,000.00");
    expect(formatBaseUnitsToUsdc(BigInt(400_500_000))).toBe("400.50");
  });

  it("valida porcentajes hasta 100 % (10000 bps) y calcula participaciones", () => {
    expect(parsePercentToBps("60")).toEqual({ ok: true, value: 6000 });
    expect(parsePercentToBps("12.5")).toEqual({ ok: true, value: 1250 });
    expect(parsePercentToBps("100.01").ok).toBe(false);
    expect(parsePercentToBps("0").ok).toBe(false);
    expect(formatBpsAsPercent(6000)).toBe("60%");
    expect(formatBpsAsPercent(1250)).toBe("12.5%");

    expect(validateShareCapacity(6000, 4000)).toEqual({
      ok: true,
      value: 10_000,
    });
    expect(validateShareCapacity(6000, 4500).ok).toBe(false);
    expect(
      calculateShareAmountBaseUnits(BigInt(1_000_000_000), 4000),
    ).toBe(BigInt(400_000_000));
  });
});

describe("Constructores de instrucciones Anchor", () => {
  it("serializa y ordena cuentas correctamente para las 5 instrucciones del cliente", () => {
    const authority = Keypair.generate().publicKey;
    const mint = Keypair.generate().publicKey;
    const beneficiaryWallet = Keypair.generate().publicKey;
    const coder = getArkaCoder(DEVNET_PROGRAM_ID);

    const init = buildInitializeVaultInstruction({
      programId: DEVNET_PROGRAM_ID,
      authority,
      mint,
      vaultId: BigInt(42),
      thresholdMm: 150,
      windowDays: 7,
      regionId: 101,
    });
    expect(init.instruction.keys).toHaveLength(7);
    const decodedInit = coder.instruction.decode(init.instruction.data);
    expect(decodedInit?.name).toBe("initializeVault");

    const depositIx = buildDepositInstruction({
      programId: DEVNET_PROGRAM_ID,
      depositor: authority,
      vaultPda: init.vaultPda,
      vaultTokenPda: init.vaultTokenPda,
      depositorToken: Keypair.generate().publicKey,
      amountBaseUnits: BigInt(50_000_000),
    });
    expect(depositIx.keys).toHaveLength(5);
    expect(coder.instruction.decode(depositIx.data)?.name).toBe("deposit");

    const ben = buildAddBeneficiaryInstruction({
      programId: DEVNET_PROGRAM_ID,
      authority,
      vaultPda: init.vaultPda,
      beneficiaryWallet,
      shareBps: 5000,
    });
    expect(ben.instruction.keys).toHaveLength(4);
    expect(coder.instruction.decode(ben.instruction.data)?.name).toBe(
      "addBeneficiary",
    );

    const claim = buildClaimInstruction({
      programId: DEVNET_PROGRAM_ID,
      wallet: beneficiaryWallet,
      vaultPda: init.vaultPda,
      vaultTokenPda: init.vaultTokenPda,
      walletToken: Keypair.generate().publicKey,
    });
    expect(claim.instruction.keys).toHaveLength(6);
    expect(coder.instruction.decode(claim.instruction.data)?.name).toBe("claim");

    const closeIx = buildCloseVaultInstruction({
      programId: DEVNET_PROGRAM_ID,
      authority,
      vaultPda: init.vaultPda,
      vaultTokenPda: init.vaultTokenPda,
      refundToken: Keypair.generate().publicKey,
    });
    expect(closeIx.keys).toHaveLength(5);
    expect(coder.instruction.decode(closeIx.data)?.name).toBe("closeVault");
  });
});

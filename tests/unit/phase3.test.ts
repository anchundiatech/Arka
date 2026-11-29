import { describe, expect, it } from "vitest";
import { Keypair } from "@solana/web3.js";
import {
  validateAddBeneficiaryInput,
  validateDepositInput,
  validateVaultCreationInput,
} from "@/lib/solana/vault-validation";

describe("Validaciones de creación de bóveda", () => {
  it("acepta valores válidos dentro de los rangos del contrato", () => {
    const result = validateVaultCreationInput({
      vaultId: "1795883056640",
      regionId: "101",
      thresholdMm: "150",
      windowDays: "7",
    });

    expect(result).toEqual({
      ok: true,
      value: {
        vaultId: BigInt("1795883056640"),
        regionId: 101,
        thresholdMm: 150,
        windowDays: 7,
      },
    });
  });

  it("rechaza umbrales, regiones o ventanas inválidas", () => {
    expect(
      validateVaultCreationInput({
        vaultId: "0",
        regionId: "101",
        thresholdMm: "150",
        windowDays: "7",
      }).ok,
    ).toBe(false);

    expect(
      validateVaultCreationInput({
        vaultId: "12",
        regionId: "101",
        thresholdMm: "0",
        windowDays: "7",
      }).ok,
    ).toBe(false);

    expect(
      validateVaultCreationInput({
        vaultId: "12",
        regionId: "101",
        thresholdMm: "150",
        windowDays: "400",
      }).ok,
    ).toBe(false);
  });
});

describe("Validaciones de beneficiarios y depósitos USDC", () => {
  it("valida dirección base58, duplicados y suma máxima de 100 %", () => {
    const wallet1 = Keypair.generate().publicKey.toBase58();
    const wallet2 = Keypair.generate().publicKey.toBase58();

    expect(
      validateAddBeneficiaryInput({
        walletInput: "no-valida",
        percentInput: "40",
        currentTotalBps: 0,
      }).ok,
    ).toBe(false);

    expect(
      validateAddBeneficiaryInput({
        walletInput: wallet1,
        percentInput: "40",
        currentTotalBps: 6000,
        existingWallets: [wallet1],
      }).ok,
    ).toBe(false);

    expect(
      validateAddBeneficiaryInput({
        walletInput: wallet2,
        percentInput: "45",
        currentTotalBps: 6000,
        existingWallets: [wallet1],
      }).ok,
    ).toBe(false);

    expect(
      validateAddBeneficiaryInput({
        walletInput: wallet2,
        percentInput: "40",
        currentTotalBps: 6000,
        existingWallets: [wallet1],
      }),
    ).toEqual({
      ok: true,
      value: {
        walletAddress: wallet2,
        shareBps: 4000,
      },
    });
  });

  it("valida depósitos USDC contra el saldo disponible", () => {
    expect(validateDepositInput("10", BigInt(15_000_000))).toEqual({
      ok: true,
      value: BigInt(10_000_000),
    });
    expect(validateDepositInput("20", BigInt(15_000_000)).ok).toBe(false);
    expect(validateDepositInput("0", BigInt(15_000_000)).ok).toBe(false);
  });
});

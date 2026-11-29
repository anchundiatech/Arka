import { describe, expect, it } from "vitest";
import { Keypair, Transaction, type VersionedTransaction } from "@solana/web3.js";
import {
  DEFAULT_DEVNET_RPC_URL,
  USDC_DECIMALS,
  getExplorerAddressUrl,
  getExplorerTxUrl,
} from "@/lib/config/constants";
import { parsePublicConfig } from "@/lib/config/env";
import {
  validateEmail,
  validateEmailCode,
} from "@/lib/auth/email-validation";
import {
  deriveEmailLoginPhase,
  formatPollarAuthError,
} from "@/lib/auth/pollar-helpers";
import {
  createDevnetAnchorSigner,
  parseSolanaPublicKey,
  shortenAddress,
} from "@/lib/solana/signer";

describe("Configuración pública y constantes ARKA", () => {
  it("centraliza USDC en 6 decimales y construye enlaces de Explorer", () => {
    expect(USDC_DECIMALS).toBe(6);
    expect(getExplorerTxUrl("5abc", "devnet")).toBe(
      "https://explorer.solana.com/tx/5abc?cluster=devnet",
    );
    expect(
      getExplorerAddressUrl("11111111111111111111111111111111", "devnet"),
    ).toBe(
      "https://explorer.solana.com/address/11111111111111111111111111111111?cluster=devnet",
    );
  });

  it("aplica valores por defecto seguros al leer variables públicas", () => {
    const parsed = parsePublicConfig({
      NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY: "  ",
      NEXT_PUBLIC_SOLANA_NETWORK: "invalid",
      NEXT_PUBLIC_SOLANA_RPC_URL: "ftp://bad-rpc",
      NEXT_PUBLIC_PROGRAM_ID: "",
      NEXT_PUBLIC_USDC_MINT: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    });

    expect(parsed.pollarPublishableKey).toBeNull();
    expect(parsed.solanaNetwork).toBe("devnet");
    expect(parsed.solanaRpcUrl).toBe(DEFAULT_DEVNET_RPC_URL);
    expect(parsed.programId).toBeNull();
    expect(parsed.usdcMint).toBe(
      "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    );
  });
});

describe("Validación y estados de autenticación por correo (Pollar)", () => {
  it("valida correos electrónicos y códigos OTP", () => {
    expect(validateEmail("").valid).toBe(false);
    expect(validateEmail("invalido@").valid).toBe(false);
    expect(validateEmail("agricultor@arka.org").valid).toBe(true);

    expect(validateEmailCode("").valid).toBe(false);
    expect(validateEmailCode("12ab").valid).toBe(false);
    expect(validateEmailCode("123456").valid).toBe(true);
  });

  it("traduce AuthState y códigos de error a mensajes en español", () => {
    expect(deriveEmailLoginPhase({ step: "idle" })).toBe("idle");
    expect(
      deriveEmailLoginPhase({ step: "sending_email", email: "a@b.com" }),
    ).toBe("sending");
    expect(
      deriveEmailLoginPhase({
        step: "entering_code",
        clientSessionId: "s1",
        email: "a@b.com",
      }),
    ).toBe("awaiting_code");

    expect(formatPollarAuthError("EMAIL_CODE_INVALID")).toMatch(/incorrecto/i);
    expect(formatPollarAuthError("EMAIL_CODE_EXPIRED")).toMatch(/expiró/i);
  });
});

describe("Firmante Solana Devnet compatible con Anchor", () => {
  it("valida direcciones Solana base58 y acorta etiquetas", () => {
    const kp = Keypair.generate();
    const addr = kp.publicKey.toBase58();
    expect(parseSolanaPublicKey(addr)?.toBase58()).toBe(addr);
    expect(parseSolanaPublicKey("no-es-pubkey")).toBeNull();
    expect(shortenAddress(addr)).toContain("...");
  });

  it("construye DevnetAnchorSigner con fallback de signAllTransactions", async () => {
    const kp = Keypair.generate();
    expect(createDevnetAnchorSigner({ publicKey: null })).toBeNull();

    const signer = createDevnetAnchorSigner({
      publicKey: kp.publicKey,
      signTransaction: async <T extends Transaction | VersionedTransaction>(
        tx: T,
      ) => tx,
    });

    expect(signer).not.toBeNull();
    if (!signer) return;
    expect(signer.publicKey.toBase58()).toBe(kp.publicKey.toBase58());
    const txs = [new Transaction(), new Transaction()];
    const signed = await signer.signAllTransactions(txs);
    expect(signed).toHaveLength(2);
  });
});

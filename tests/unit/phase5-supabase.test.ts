import { describe, expect, it } from "vitest";
import { Keypair } from "@solana/web3.js";
import {
  DirectoryConfigError,
  DirectoryRequestError,
  findProfileByEmail,
  findProfilesByWallets,
  readSupabaseServerConfig,
  upsertBeneficiaryProfile,
} from "@/lib/server/supabase-directory";

describe("Directorio servidor Supabase (correo <-> wallet Solana)", () => {
  const sampleConfig = {
    url: "https://example-project.supabase.co",
    serviceRoleKey: "sb_secret_test_key",
  };

  it("lee configuración solo desde variables de servidor", () => {
    expect(readSupabaseServerConfig({})).toBeNull();
    expect(
      readSupabaseServerConfig({
        SUPABASE_URL: "https://abc.supabase.co/",
        SUPABASE_SERVICE_ROLE_KEY: "service_key",
      }),
    ).toEqual({
      url: "https://abc.supabase.co",
      serviceRoleKey: "service_key",
    });
  });

  it("rechaza con DirectoryConfigError cuando falta configurar Supabase", async () => {
    await expect(
      findProfileByEmail("maria@arka.org", { config: null }),
    ).rejects.toBeInstanceOf(DirectoryConfigError);
  });

  it("valida correos y direcciones Solana antes de consultar Supabase", async () => {
    await expect(
      findProfileByEmail("correo-invalido", { config: sampleConfig }),
    ).rejects.toBeInstanceOf(DirectoryRequestError);

    await expect(
      upsertBeneficiaryProfile(
        {
          email: "maria@arka.org",
          walletAddress: "direccion-invalida",
        },
        { config: sampleConfig },
      ),
    ).rejects.toBeInstanceOf(DirectoryRequestError);
  });

  it("resuelve correo, consulta múltiples wallets y guarda vínculos con PostgREST", async () => {
    const wallet = Keypair.generate().publicKey.toBase58();
    const calls: Array<{ url: string; method: string; body?: string }> = [];

    const mockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      calls.push({
        url,
        method: init?.method ?? "GET",
        body: typeof init?.body === "string" ? init.body : undefined,
      });

      return new Response(
        JSON.stringify([
          {
            email: "maria@arka.org",
            wallet_address: wallet,
            full_name: "María López",
            updated_at: "2026-11-28T19:40:00Z",
          },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const upserted = await upsertBeneficiaryProfile(
      {
        email: "Maria@Arka.org",
        walletAddress: wallet,
        fullName: "María López",
      },
      { config: sampleConfig, fetchImpl: mockFetch },
    );

    expect(upserted.email).toBe("maria@arka.org");
    expect(upserted.walletAddress).toBe(wallet);
    expect(calls[0]?.method).toBe("POST");

    const found = await findProfileByEmail("MARIA@arka.org", {
      config: sampleConfig,
      fetchImpl: mockFetch,
    });
    expect(found?.walletAddress).toBe(wallet);

    const list = await findProfilesByWallets([wallet, "invalida"], {
      config: sampleConfig,
      fetchImpl: mockFetch,
    });
    expect(list).toHaveLength(1);
    expect(list[0]?.email).toBe("maria@arka.org");
  });
});

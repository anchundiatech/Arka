"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { parseSolanaPublicKey } from "@/lib/solana/signer";

export function VaultLookupForm() {
  const router = useRouter();
  const [addressInput, setAddressInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = parseSolanaPublicKey(addressInput);
    if (!parsed) {
      setError("Ingresa una dirección Solana válida en formato base58.");
      return;
    }
    setError(null);
    router.push(`/dashboard/vault/${parsed.toBase58()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-box border border-base-300 bg-base-100 p-5"
    >
      <p className="eyebrow">Consulta directa</p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="form-control w-full flex-1">
          <label
            htmlFor="vault-lookup-input"
            className="label pb-1.5 text-sm font-medium"
          >
            Abrir una bóveda por dirección
          </label>
          <input
            id="vault-lookup-input"
            type="text"
            value={addressInput}
            aria-invalid={error !== null}
            aria-describedby={error ? "vault-lookup-error" : undefined}
            onChange={(event) => {
              setAddressInput(event.target.value);
              if (error) setError(null);
            }}
            placeholder="Dirección PDA de la bóveda en Devnet"
            className="input input-bordered min-h-11 w-full font-mono text-sm"
          />
        </div>

        <button
          type="submit"
          className="btn btn-outline min-h-11 border-base-300 px-5 text-sm font-semibold"
        >
          Abrir bóveda
        </button>
      </div>

      {error && (
        <p
          id="vault-lookup-error"
          role="alert"
          className="mt-3 text-sm text-error"
        >
          {error}
        </p>
      )}
    </form>
  );
}

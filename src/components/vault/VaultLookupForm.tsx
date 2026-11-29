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
      className="rounded-xl border border-base-300 bg-base-100 p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="form-control flex-1">
          <label
            htmlFor="vault-lookup-input"
            className="label pb-1.5 text-sm font-medium text-base-content"
          >
            Consultar bóveda por dirección (para inspeccionar o aportar USDC)
          </label>
          <input
            id="vault-lookup-input"
            type="text"
            value={addressInput}
            onChange={(event) => {
              setAddressInput(event.target.value);
              if (error) setError(null);
            }}
            placeholder="Dirección PDA de la bóveda en Devnet"
            className="input input-bordered min-h-11 w-full border-base-300 bg-base-100 font-mono text-xs sm:text-sm text-base-content"
          />
        </div>

        <button
          type="submit"
          className="btn btn-outline min-h-11 border-base-300 px-5 text-sm font-semibold text-base-content hover:bg-base-200"
        >
          Abrir bóveda
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-sm text-error">
          {error}
        </p>
      )}
    </form>
  );
}

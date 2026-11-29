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
      setError("Ese código no es válido. Revisa que lo hayas copiado completo.");
      return;
    }
    setError(null);
    router.push(`/vault/${parsed.toBase58()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-box border border-base-300 bg-base-100 p-5"
    >
      <p className="eyebrow">¿Te compartieron una bóveda?</p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="form-control w-full flex-1">
          <label
            htmlFor="vault-lookup-input"
            className="label pb-1.5 text-sm font-medium"
          >
            Código de la bóveda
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
            placeholder="Pega aquí el código que te enviaron"
            autoComplete="off"
            spellCheck={false}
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

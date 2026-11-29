"use client";

import { useState, type FormEvent } from "react";
import type { TxActionState } from "@/hooks/useTxAction";
import { formatBaseUnitsToUsdc } from "@/lib/solana/amounts";
import { USDC_DECIMALS } from "@/lib/config/constants";
import { validateDepositInput } from "@/lib/solana/vault-validation";
import { TxFeedbackBanner } from "@/components/ui/TxFeedbackBanner";

export function DepositForm({
  disabled,
  userUsdcBalanceBaseUnits,
  hasUserUsdcAta,
  txState,
  onDeposit,
}: {
  disabled: boolean;
  userUsdcBalanceBaseUnits: bigint | null;
  hasUserUsdcAta: boolean;
  txState: TxActionState;
  onDeposit: (amountInput: string) => Promise<boolean>;
}) {
  const [amountInput, setAmountInput] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const walletReady = userUsdcBalanceBaseUnits !== null;
  const busy = disabled || !walletReady || txState.status === "loading";

  const handleUseMax = () => {
    if (
      userUsdcBalanceBaseUnits === null ||
      userUsdcBalanceBaseUnits <= BigInt(0)
    ) {
      return;
    }
    const whole = userUsdcBalanceBaseUnits / BigInt(10 ** USDC_DECIMALS);
    const frac = (userUsdcBalanceBaseUnits % BigInt(10 ** USDC_DECIMALS))
      .toString()
      .padStart(USDC_DECIMALS, "0")
      .replace(/0+$/, "");
    setAmountInput(frac.length > 0 ? `${whole}.${frac}` : whole.toString());
    setLocalError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const check = validateDepositInput(
      amountInput,
      hasUserUsdcAta ? userUsdcBalanceBaseUnits : BigInt(0),
    );
    if (!check.ok) {
      setLocalError(check.error);
      return;
    }
    setLocalError(null);
    const ok = await onDeposit(amountInput);
    if (ok) {
      setAmountInput("");
    }
  };

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className="space-y-4 rounded-box border border-base-300 bg-base-100 p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="eyebrow">Aporte · USDC</p>
          <h2 className="mt-1 font-display text-2xl font-semibold">
            Aportar a la bóveda
          </h2>
        </div>
        <span
          id="deposit-balance"
          className="tabular font-mono text-xs text-base-content/70"
        >
          Disponible:{" "}
          {userUsdcBalanceBaseUnits !== null
            ? `${formatBaseUnitsToUsdc(userUsdcBalanceBaseUnits)} USDC`
            : "Conecta cuenta"}
        </span>
      </div>

      {!walletReady && (
        <div className="alert alert-soft alert-info">
          <span>
            Conecta una cuenta Solana con saldo USDC en Devnet para poder
            depositar.
          </span>
        </div>
      )}

      {!hasUserUsdcAta && userUsdcBalanceBaseUnits !== null && (
        <div className="alert alert-soft alert-warning">
          <span>
            Tu cuenta aún no tiene saldo USDC para este mint en Devnet.
          </span>
        </div>
      )}

      <div className="form-control w-full">
        <label
          htmlFor="deposit-usdc-input"
          className="label pb-1.5 text-sm font-medium"
        >
          Monto a depositar (USDC)
        </label>
        <div className="flex gap-2">
          <input
            id="deposit-usdc-input"
            type="text"
            inputMode="decimal"
            disabled={busy}
            value={amountInput}
            aria-invalid={localError !== null}
            aria-describedby={`deposit-balance${localError ? " deposit-error" : ""}`}
            onChange={(event) => {
              setAmountInput(event.target.value);
              if (localError) setLocalError(null);
            }}
            placeholder="25.00"
            className="input input-bordered min-h-11 flex-1 font-mono text-sm"
          />
          <button
            type="button"
            disabled={
              busy ||
              userUsdcBalanceBaseUnits === null ||
              userUsdcBalanceBaseUnits <= BigInt(0)
            }
            onClick={handleUseMax}
            className="btn btn-outline min-h-11 border-base-300 px-3 text-xs font-medium"
          >
            Máximo
          </button>
        </div>
      </div>

      {localError && (
        <div id="deposit-error" role="alert" className="alert alert-soft alert-error">
          <span>{localError}</span>
        </div>
      )}

      <TxFeedbackBanner
        state={txState}
        loadingText="Confirmando depósito USDC en Solana Devnet..."
      />

      <button
        type="submit"
        disabled={busy}
        className="btn btn-primary min-h-11 w-full text-sm font-semibold sm:w-auto sm:px-6"
      >
        {txState.status === "loading" ? "Depositando..." : "Depositar USDC"}
      </button>
    </form>
  );
}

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

  const handleUseMax = () => {
    if (userUsdcBalanceBaseUnits === null || userUsdcBalanceBaseUnits <= BigInt(0)) {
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
      className="space-y-4 rounded-xl border border-base-300 bg-base-100 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-base-content">
          Aportar USDC a la bóveda
        </h2>
        <span className="font-mono text-xs text-slate-700">
          Disponible:{" "}
          {userUsdcBalanceBaseUnits !== null
            ? `${formatBaseUnitsToUsdc(userUsdcBalanceBaseUnits)} USDC`
            : "Conecta cuenta"}
        </span>
      </div>

      {!hasUserUsdcAta && userUsdcBalanceBaseUnits !== null && (
        <p className="rounded-lg border border-base-300 bg-base-200 p-3 text-xs text-slate-700">
          Tu cuenta aún no tiene saldo USDC para este mint en Devnet.
        </p>
      )}

      <div className="form-control w-full">
        <label
          htmlFor="deposit-usdc-input"
          className="label pb-1.5 text-sm font-medium text-base-content"
        >
          Monto a depositar (USDC)
        </label>
        <div className="flex gap-2">
          <input
            id="deposit-usdc-input"
            type="text"
            inputMode="decimal"
            disabled={disabled || txState.status === "loading"}
            value={amountInput}
            onChange={(event) => {
              setAmountInput(event.target.value);
              if (localError) setLocalError(null);
            }}
            placeholder="25.00"
            className="input input-bordered min-h-11 flex-1 border-base-300 bg-base-100 font-mono text-sm text-base-content"
          />
          <button
            type="button"
            disabled={
              disabled ||
              !userUsdcBalanceBaseUnits ||
              userUsdcBalanceBaseUnits <= BigInt(0)
            }
            onClick={handleUseMax}
            className="btn btn-outline min-h-11 border-base-300 px-3 text-xs font-medium text-base-content"
          >
            Máximo
          </button>
        </div>
      </div>

      {localError && (
        <div
          role="alert"
          className="rounded-lg border border-error bg-red-50 p-3 text-sm text-error"
        >
          {localError}
        </div>
      )}

      <TxFeedbackBanner
        state={txState}
        loadingText="Confirmando depósito USDC en Solana Devnet..."
      />

      <button
        type="submit"
        disabled={disabled || txState.status === "loading"}
        className="btn btn-primary min-h-11 w-full text-sm font-semibold sm:w-auto sm:px-6"
      >
        {txState.status === "loading" ? "Depositando..." : "Depositar USDC"}
      </button>
    </form>
  );
}

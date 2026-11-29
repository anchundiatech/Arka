"use client";

import { createContext } from "react";
import type { EmailLoginPhase } from "@/lib/auth/pollar-helpers";

export interface ArkaAuthContextValue {
  /** True cuando NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY está configurada */
  configured: boolean;
  configStatus: "loading" | "ready" | "error" | "unconfigured";
  phase: EmailLoginPhase;
  isAuthenticated: boolean;
  verified: boolean;
  email: string | null;
  pendingEmail: string | null;
  /** Dirección Solana generada/asociada por Pollar (si la app tiene Solana habilitado) */
  pollarSolanaAddress: string | null;
  errorMessage: string | null;
  sendEmailCode: (email: string) => void;
  verifyEmailCode: (code: string) => void;
  cancelLogin: () => void;
  logout: () => Promise<void>;
  retryConfig: () => void;
}

export const DEFAULT_ARKA_AUTH_CONTEXT: ArkaAuthContextValue = {
  configured: false,
  configStatus: "unconfigured",
  phase: "idle",
  isAuthenticated: false,
  verified: false,
  email: null,
  pendingEmail: null,
  pollarSolanaAddress: null,
  errorMessage: null,
  sendEmailCode: () => {},
  verifyEmailCode: () => {},
  cancelLogin: () => {},
  logout: async () => {},
  retryConfig: () => {},
};

export const ArkaAuthContext = createContext<ArkaAuthContextValue>(
  DEFAULT_ARKA_AUTH_CONTEXT,
);

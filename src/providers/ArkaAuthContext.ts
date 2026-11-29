"use client";

import { createContext } from "react";
import type { EmailLoginPhase } from "@/lib/auth/pollar-helpers";

export interface SolanaAuthAdapterOption {
  id: string;
  label: string;
  iconUrl: string | null;
}

export interface ArkaAuthContextValue {
  configured: boolean;
  configStatus: "loading" | "ready" | "error" | "unconfigured";
  phase: EmailLoginPhase;
  isAuthenticated: boolean;
  verified: boolean;
  email: string | null;
  pendingEmail: string | null;
  pollarSolanaAddress: string | null;
  canSignWithPollar: boolean;
  solanaAdapters: SolanaAuthAdapterOption[];
  loginWithSolana: (provider: string) => void;
  signWithPollar: ((transaction: string) => Promise<string>) | null;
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
  canSignWithPollar: false,
  solanaAdapters: [],
  loginWithSolana: () => {},
  signWithPollar: null,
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

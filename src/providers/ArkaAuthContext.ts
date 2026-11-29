"use client";

import { createContext } from "react";
import type {
  EmailLoginPhase,
  LastLoginProvider,
} from "@/lib/auth/pollar-helpers";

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
  /**
   * Dirección Solana de la sesión Pollar, solo cuando es una wallet `external`
   * (conectada de verdad, p. ej. Phantom/Solflare vía Pollar). Las wallets
   * embebidas de Pollar no pueden firmar las instrucciones Anchor de ARKA.
   */
  pollarSolanaAddress: string | null;
  /**
   * Dirección de la wallet Solana EMBEBIDA que Pollar crea automáticamente al
   * validar el correo (`custody: "internal"`), si existe. Solo para lectura
   * e identificación del beneficiario (p. ej. vincularla en el directorio de
   * Supabase) — nunca para firmar: el contrato actual exige la firma del
   * beneficiario en `claim` y una wallet embebida no puede darla.
   */
  pollarEmbeddedAddress: string | null;
  canSignWithPollar: boolean;
  solanaAdapters: SolanaAuthAdapterOption[];
  loginWithSolana: (provider: string) => void;
  signWithPollar: ((transaction: string) => Promise<string>) | null;
  errorMessage: string | null;
  /** De dónde vino el último intento que terminó en error ("email", "wallet", ...), o null. */
  lastLoginProvider: LastLoginProvider;
  sendEmailCode: (email: string) => void;
  /** Reenvía el código OTP reutilizando el login por correo en curso. */
  resendEmailCode: (email: string) => void;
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
  pollarEmbeddedAddress: null,
  canSignWithPollar: false,
  solanaAdapters: [],
  loginWithSolana: () => {},
  signWithPollar: null,
  errorMessage: null,
  lastLoginProvider: null,
  sendEmailCode: () => {},
  resendEmailCode: () => {},
  verifyEmailCode: () => {},
  cancelLogin: () => {},
  logout: async () => {},
  retryConfig: () => {},
};

export const ArkaAuthContext = createContext<ArkaAuthContextValue>(
  DEFAULT_ARKA_AUTH_CONTEXT,
);

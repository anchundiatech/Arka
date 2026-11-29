# ARKA

**Programmable financial protection for more resilient communities.**

Imagine being a farmer who loses an entire harvest to a flood triggered by El Niño.

You don't just lose your crops—you also lose your income and the ability to plant again.

Now imagine that before that emergency struck, a fund was already prepared to help you.

That is the purpose of **Arka**.

We are building financial infrastructure on **Solana** that makes it possible to create community **USDC** vaults, define verifiable climate conditions, and distribute funds to vulnerable farmers and families when an emergency occurs.

Through smart contracts and oracles, we aim to make financial aid more transparent, programmable, and accessible.

---

## Key Features

- **Email & Wallet Authentication with Pollar:** Seamless email sign-in powered by `@pollar/core` and `@pollar/react`, alongside Solana wallet adapter support (`@pollar/solana-wallet-standard-adapter` and `@solana/wallet-adapter-react`).
- **Programmable Climate Vaults on Solana:** Create and manage vaults (`initializeVault`) tied to an authorized organization, region (`regionId`), rainfall threshold (`thresholdMm`), and measurement window (`windowDays`).
- **USDC Deposits (SPL Token):** Transfer USDC (`deposit`) directly into a vault's token account (`vaultToken`).
- **Beneficiary Management:** Register beneficiaries on-chain (`addBeneficiary`) with shares defined in basis points (`shareBps`, up to `10000` bps = 100%), backed by an `email ↔ wallet` directory in Supabase.
- **Oracle-Driven Activation & Claims:** Submit verified climate readings (`submitReading`), automatically transition the vault to `Triggered` when the threshold is met, allow each beneficiary to claim their assigned share (`claim`), and close the vault (`closeVault`) when applicable.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16, React 19, TypeScript 5, Tailwind CSS v4, DaisyUI v5 |
| **Blockchain / Solana** | `@coral-xyz/anchor` (`0.32.1`), `@solana/web3.js`, `@solana/spl-token`, `@solana/kit`, `@solana/react` |
| **Auth / Wallet** | Pollar SDK (`@pollar/core`, `@pollar/react`, `@pollar/solana-wallet-standard-adapter`) |
| **Database** | Supabase (`@supabase/supabase-js`, `@supabase/ssr`) with Row Level Security (RLS) |
| **Testing & Quality** | Vitest (`vitest.config.mts`, `vitest.devnet.config.mts`), ESLint 9, TypeScript |

---

## Prerequisites

- **Node.js** (compatible with Next.js 16 / React 19)
- **pnpm** (the repository includes `pnpm-lock.yaml` and `pnpm-workspace.yaml`)
- A **Supabase** project (for the beneficiary directory)
- A **Pollar** publishable key (`NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY`)
- The deployed Solana Devnet program ID (`NEXT_PUBLIC_PROGRAM_ID`) and test USDC mint (`NEXT_PUBLIC_USDC_MINT`)

---

## Getting Started

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

Variables defined in [`.env.example`](.env.example):

```env
# Public configuration for the ARKA frontend (Solana Devnet)
# Never put private keys or secrets with the NEXT_PUBLIC_ prefix

NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY=
NEXT_PUBLIC_SOLANA_NETWORK=devnet
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_PROGRAM_ID=
NEXT_PUBLIC_USDC_MINT=

# Server-side Supabase credentials (NEVER use the NEXT_PUBLIC_ prefix)
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

### 3. Set up the Supabase database

Run [`supabase/schema.sql`](supabase/schema.sql) in your Supabase project's **SQL Editor** to create the `public.beneficiary_profiles` table (`email`, `wallet_address`, `full_name`, `updated_at`) with RLS enabled for server-side-only access from Next.js.

---

## Available Scripts

Defined in [`package.json`](package.json):

| Command | Description |
|---|---|
| `pnpm dev` | Starts the Next.js development server (`http://localhost:3000`). |
| `pnpm build` | Builds the application for production (`next build --webpack`). |
| `pnpm start` | Starts the compiled production server. |
| `pnpm lint` | Runs ESLint across the project. |
| `pnpm typecheck` | Runs TypeScript type checking (`tsc --noEmit`). |
| `pnpm test` | Runs unit tests with Vitest. |
| `pnpm test:devnet` | Runs integration tests against Solana Devnet (`vitest.devnet.config.mts`). |

---

## Application Routes

- `/` — Landing page introducing the vault flow (*Reserve → Trigger → Claim*).
- `/login` — Email sign-in via Pollar.
- `/dashboard` — Main dashboard to view, look up, and create vaults.
- `/dashboard/vault` — Vault detail view (deposits, beneficiaries, and status).
- `/claim` — Beneficiary portal to link an email/wallet and claim funds once a vault is `Triggered`.
- `/api/beneficiaries` — Server API endpoint to query and register profiles in `beneficiary_profiles` (Supabase).

---

## Project Structure

```text
├── idl.json                 # Anchor IDL for the "arka" program
├── SPEC.md                  # MVP functional specification
├── supabase/
│   └── schema.sql           # SQL schema for the beneficiary directory
├── src/
│   ├── app/                 # App Router routes (page, login, dashboard, claim, api)
│   ├── components/          # UI components (auth, claim, solana, ui, vault)
│   ├── hooks/               # Hooks for auth, signing, vaults, deposits, and claims
│   ├── lib/
│   │   ├── auth/            # Pollar helpers and email validation
│   │   ├── config/          # Constants and safe environment variable parsing
│   │   ├── server/          # Server-side Supabase directory client
│   │   └── solana/          # Connection, PDAs, IDL, amounts, signing, and validation
│   └── providers/           # Global providers and auth context
└── tests/
    ├── unit/                # Unit tests (phase1, phase2, phase3, phase5-supabase)
    └── integration/         # Devnet integration tests
```

---

## Anchor Program (`idl.json`)

The `arka` program (`0.1.0`) defines the following instructions and accounts in [`idl.json`](idl.json):

- **Administration & Oracle:** `initializeConfig`, `setOracle`, `registerOrganization`, `revokeOrganization`
- **Vault Lifecycle:** `initializeVault`, `deposit`, `addBeneficiary`, `submitReading`, `claim`, `closeVault`
- **Accounts:** `GlobalConfig`, `Organization`, `Vault`, `Beneficiary`
- **Vault States (`VaultStatus`):** `Active`, `Triggered`

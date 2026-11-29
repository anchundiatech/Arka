-- Tabla directorio de beneficiarios para ARKA (correo electrónico <-> wallet Solana)
-- Ejecutar en el SQL Editor de tu proyecto Supabase

create table if not exists public.beneficiary_profiles (
  email text primary key,
  wallet_address text not null unique,
  full_name text,
  updated_at timestamptz not null default now()
);

create index if not exists beneficiary_profiles_wallet_idx
  on public.beneficiary_profiles (wallet_address);

-- Con RLS habilitado y sin políticas públicas, solo el servidor Next.js
-- (usando SUPABASE_SERVICE_ROLE_KEY) puede leer o escribir perfiles.
alter table public.beneficiary_profiles enable row level security;

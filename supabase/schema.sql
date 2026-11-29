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

-- Rol elegido por cada identidad (correo de Pollar o dirección Solana) al
-- registrarse: "ong" (crea bóvedas) o "beneficiario" (cobra fondos). El rol
-- "admin" nunca se guarda aquí: se deduce siempre de GlobalConfig.admin en
-- el contrato. Se guarda una sola vez (ver on_conflict=identity con
-- resolution=ignore-duplicates en supabase-roles.ts); cambiarlo requiere una
-- acción administrativa aparte.
create table if not exists public.user_roles (
  identity text primary key,
  identity_type text not null check (identity_type in ('email', 'wallet')),
  role text not null check (role in ('ong', 'beneficiario')),
  created_at timestamptz not null default now()
);

-- Con RLS habilitado y sin políticas públicas, solo el servidor Next.js
-- (usando SUPABASE_SERVICE_ROLE_KEY) puede leer o escribir roles.
alter table public.user_roles enable row level security;

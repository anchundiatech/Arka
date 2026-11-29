import { NextResponse } from "next/server";
import {
  RoleConfigError,
  RoleRequestError,
  getRoleByIdentity,
  normalizeRoleIdentity,
  setRoleForIdentity,
  type StoredArkaRole,
} from "@/lib/server/supabase-roles";

const VALID_ROLES: readonly StoredArkaRole[] = ["ong", "beneficiario"];

function handleRoleError(error: unknown): NextResponse {
  if (error instanceof RoleConfigError) {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  if (error instanceof RoleRequestError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  return NextResponse.json(
    { error: "Error inesperado al consultar el rol." },
    { status: 500 },
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const identityParam = searchParams.get("identity");

  if (!identityParam) {
    return NextResponse.json(
      { error: "Debes indicar el parámetro identity." },
      { status: 400 },
    );
  }

  const normalized = normalizeRoleIdentity(identityParam);
  if (!normalized) {
    return NextResponse.json(
      { error: "La identidad indicada no es un correo ni una cuenta Solana válida." },
      { status: 400 },
    );
  }

  try {
    const record = await getRoleByIdentity(normalized.identity);
    return NextResponse.json({ role: record?.role ?? null });
  } catch (error) {
    return handleRoleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      identity?: unknown;
      role?: unknown;
    };

    if (typeof body.identity !== "string" || typeof body.role !== "string") {
      return NextResponse.json(
        { error: "Identidad y rol son obligatorios." },
        { status: 400 },
      );
    }

    if (!VALID_ROLES.includes(body.role as StoredArkaRole)) {
      return NextResponse.json(
        { error: "El rol debe ser 'ong' o 'beneficiario'." },
        { status: 400 },
      );
    }

    const normalized = normalizeRoleIdentity(body.identity);
    if (!normalized) {
      return NextResponse.json(
        { error: "La identidad indicada no es un correo ni una cuenta Solana válida." },
        { status: 400 },
      );
    }

    const requestedRole = body.role as StoredArkaRole;
    const record = await setRoleForIdentity({
      identity: normalized.identity,
      identityType: normalized.identityType,
      role: requestedRole,
    });

    if (record.role !== requestedRole) {
      // Escritura única: ya existía un rol distinto para esta identidad y la
      // base de datos ignoró el conflicto. Se informa cuál quedó guardado.
      return NextResponse.json(
        {
          role: record.role,
          error: `Esta cuenta ya tiene el rol "${record.role}" asignado y no puede cambiarse aquí.`,
        },
        { status: 409 },
      );
    }

    return NextResponse.json({ role: record.role }, { status: 200 });
  } catch (error) {
    return handleRoleError(error);
  }
}

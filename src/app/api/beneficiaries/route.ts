import { NextResponse } from "next/server";
import {
  DirectoryConfigError,
  DirectoryRequestError,
  findProfileByEmail,
  findProfilesByWallets,
  upsertBeneficiaryProfile,
} from "@/lib/server/supabase-directory";

function handleDirectoryError(error: unknown): NextResponse {
  if (error instanceof DirectoryConfigError) {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  if (error instanceof DirectoryRequestError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }
  return NextResponse.json(
    { error: "Error inesperado en el directorio de beneficiarios." },
    { status: 500 },
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email");
  const walletsParam = searchParams.get("wallets");

  try {
    if (email !== null) {
      const profile = await findProfileByEmail(email);
      if (!profile) {
        return NextResponse.json(
          {
            error:
              "Este correo aún no ha vinculado su cuenta de cobro en ARKA (/claim).",
          },
          { status: 404 },
        );
      }
      return NextResponse.json({ profile });
    }

    if (walletsParam !== null) {
      const wallets = walletsParam
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item.length > 0);
      const profiles = await findProfilesByWallets(wallets);
      return NextResponse.json({ profiles });
    }

    return NextResponse.json(
      { error: "Debes indicar el parámetro email o wallets." },
      { status: 400 },
    );
  } catch (error) {
    return handleDirectoryError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: unknown;
      walletAddress?: unknown;
      fullName?: unknown;
    };

    if (
      typeof body.email !== "string" ||
      typeof body.walletAddress !== "string"
    ) {
      return NextResponse.json(
        { error: "Correo y dirección Solana son obligatorios." },
        { status: 400 },
      );
    }

    const profile = await upsertBeneficiaryProfile({
      email: body.email,
      walletAddress: body.walletAddress,
      fullName: typeof body.fullName === "string" ? body.fullName : null,
    });

    return NextResponse.json({ profile }, { status: 200 });
  } catch (error) {
    return handleDirectoryError(error);
  }
}

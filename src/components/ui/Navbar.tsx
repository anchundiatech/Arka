"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useArkaAuth } from "@/hooks/useArkaAuth";
import { useDevnetSigner } from "@/hooks/useDevnetSigner";
import { shortenAddress } from "@/lib/solana/signer";

function NavbarInner() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, email, logout } = useArkaAuth();
  const { connected, address } = useDevnetSigner();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      router.push("/login");
    } finally {
      setSigningOut(false);
    }
  };

  const navLinkClass = (active: boolean) =>
    `btn btn-ghost min-h-11 px-3 text-sm ${
      active ? "bg-base-200 font-semibold text-primary" : "text-slate-700"
    }`;

  return (
    <header className="w-full border-b border-base-300 bg-base-100">
      <nav
        aria-label="Navegación principal"
        className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6"
      >
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href={isAuthenticated ? "/dashboard" : "/"}
            className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold tracking-tight text-base-content"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-content"
            >
              A
            </span>
            <span>ARKA</span>
            <span className="badge badge-outline badge-sm font-mono text-xs">
              Devnet
            </span>
          </Link>

          <ul className="flex flex-wrap items-center gap-1">
            {isAuthenticated && (
              <>
                <li>
                  <Link
                    href="/dashboard"
                    className={navLinkClass(pathname === "/dashboard")}
                  >
                    Panel
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/vault/create"
                    className={navLinkClass(
                      pathname === "/dashboard/vault/create",
                    )}
                  >
                    Crear bóveda
                  </Link>
                </li>
              </>
            )}
            <li>
              <Link
                href="/claim"
                className={navLinkClass(pathname === "/claim")}
              >
                Cobrar
              </Link>
            </li>
          </ul>
        </div>

        <div className="flex items-center gap-2">
          {connected && address && (
            <span
              title={address}
              className="hidden rounded-md border border-base-300 bg-base-200 px-3 py-2 font-mono text-xs text-slate-800 sm:inline-block"
            >
              Cuenta: {shortenAddress(address)}
            </span>
          )}

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              {email && (
                <span className="hidden text-sm text-slate-700 md:inline">
                  {email}
                </span>
              )}
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={signingOut}
                className="btn btn-outline min-h-11 border-base-300 px-4 text-sm text-base-content hover:bg-base-200"
              >
                {signingOut ? "Saliendo..." : "Cerrar sesión"}
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="btn btn-primary min-h-11 px-4 text-sm"
            >
              Iniciar sesión
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}

export function Navbar() {
  return (
    <Suspense
      fallback={
        <header className="h-[69px] w-full border-b border-base-300 bg-base-100" />
      }
    >
      <NavbarInner />
    </Suspense>
  );
}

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
  const { connected, address, disconnectWallet } = useDevnetSigner();
  const [signingOut, setSigningOut] = useState(false);
  const [disconnectingWallet, setDisconnectingWallet] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const hasSession = isAuthenticated || connected;

  const handleDisconnectWallet = async () => {
    setDisconnectingWallet(true);
    setSignOutError(null);
    try {
      await disconnectWallet();
    } catch {
      setSignOutError("No se pudo desconectar la wallet. Inténtalo de nuevo.");
    } finally {
      setDisconnectingWallet(false);
    }
  };

  const handleLogout = async () => {
    setSigningOut(true);
    setSignOutError(null);
    try {
      if (isAuthenticated) {
        await logout();
      }
      if (connected) {
        await disconnectWallet();
      }
      router.push("/login");
    } catch {
      setSignOutError("No se pudo cerrar la sesión. Inténtalo de nuevo.");
    } finally {
      setSigningOut(false);
    }
  };

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return (
        pathname === "/dashboard" ||
        /^\/dashboard\/vault\/[^/]+$/.test(pathname)
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const navLinkClass = (active: boolean) =>
    `btn btn-ghost min-h-11 border-b-2 px-3 text-sm ${
      active
        ? "border-primary font-semibold text-primary"
        : "border-transparent text-base-content/75"
    }`;

  return (
    <header className="w-full border-b border-base-300 bg-base-100">
      <nav
        aria-label="Navegación principal"
        className="navbar mx-auto max-w-6xl gap-2 px-4 py-2 sm:px-6"
      >
        <div className="navbar-start flex-wrap gap-x-4 gap-y-1">
          <Link
            href={hasSession ? "/dashboard" : "/"}
            className="inline-flex min-h-11 items-center gap-2.5"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 items-center justify-center rounded-field bg-primary text-primary-content"
            >
              <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none">
                <path
                  d="M16 3 27 8v9c0 6.2-4.4 10.2-11 12C9.4 27.2 5 23.2 5 17V8L16 3Z"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M11 17.5 14.5 21 21 12"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="square"
                />
              </svg>
            </span>
            <span className="font-display text-xl font-semibold tracking-tight">
              ARKA
            </span>
            <span className="badge badge-sm badge-outline font-mono text-[0.625rem]">
              DEVNET
            </span>
          </Link>

          <ul className="flex flex-wrap items-center gap-1">
            {hasSession && (
              <>
                <li>
                  <Link
                    href="/dashboard"
                    aria-current={isActive("/dashboard") ? "page" : undefined}
                    className={navLinkClass(isActive("/dashboard"))}
                  >
                    Panel
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/vault/create"
                    aria-current={
                      isActive("/dashboard/vault/create") ? "page" : undefined
                    }
                    className={navLinkClass(isActive("/dashboard/vault/create"))}
                  >
                    Crear bóveda
                  </Link>
                </li>
              </>
            )}
            <li>
              <Link
                href="/claim"
                aria-current={isActive("/claim") ? "page" : undefined}
                className={navLinkClass(isActive("/claim"))}
              >
                Cobrar
              </Link>
            </li>
          </ul>
        </div>

        <div className="navbar-end flex-wrap gap-2">
          {hasSession && connected && address && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="flex min-h-11 items-center rounded-field border border-base-300 bg-base-200 px-3 font-mono text-xs">
                <span className="sr-only">Cuenta conectada completa: {address}</span>
                <span aria-hidden="true">Wallet: {shortenAddress(address)}</span>
              </span>
              <button
                type="button"
                onClick={() => void handleDisconnectWallet()}
                disabled={disconnectingWallet}
                className="btn btn-outline min-h-11 border-base-300 px-3 text-xs"
              >
                {disconnectingWallet ? "Desconectando..." : "Desconectar wallet"}
              </button>
            </div>
          )}

          {isAuthenticated && (
            <div className="flex flex-wrap items-center gap-2">
              {email && (
                <span className="hidden text-sm text-base-content/75 lg:inline">
                  {email}
                </span>
              )}
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={signingOut}
                aria-label={email ? `Cerrar sesión de ${email}` : "Cerrar sesión"}
                className="btn btn-outline min-h-11 px-4 text-sm"
              >
                {signingOut ? "Saliendo..." : "Cerrar sesión"}
              </button>
            </div>
          )}

          {!hasSession && (
            <Link href="/login" className="btn btn-primary min-h-11 px-4 text-sm">
              Iniciar sesión
            </Link>
          )}
        </div>
      </nav>
      {signOutError && (
        <div
          role="alert"
          className="mx-auto max-w-6xl px-4 pb-3 text-sm text-error sm:px-6"
        >
          {signOutError}
        </div>
      )}
    </header>
  );
}

export function Navbar() {
  return (
    <Suspense
      fallback={
        <header className="w-full border-b border-base-300 bg-base-100">
          <div className="mx-auto h-16 max-w-6xl px-4 sm:px-6" />
        </header>
      }
    >
      <NavbarInner />
    </Suspense>
  );
}

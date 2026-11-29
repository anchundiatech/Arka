"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useArkaAuth } from "@/hooks/useArkaAuth";
import { useDevnetSigner } from "@/hooks/useDevnetSigner";
import { shortenAddress } from "@/lib/solana/signer";
import { useArkaRole, type ArkaRole } from "@/hooks/useArkaRole";
import { homeForRole, ONBOARDING_PATH, ROLE_LABEL } from "@/components/auth/role-ui";

type NavItem = {
  href: string;
  label: string;
  icon: ReactNode;
  /** Roles que ven el enlace con sesión iniciada. */
  roles: readonly ArkaRole[];
  /** Si también se muestra sin sesión. */
  publicItem?: boolean;
};

const iconProps = {
  viewBox: "0 0 24 24",
  className: "h-5 w-5 shrink-0",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Inicio",
    roles: [],
    publicItem: true,
    icon: (
      <svg {...iconProps}>
        <path d="M3 11.5 12 4l9 7.5" />
        <path d="M5.5 10v9.5h13V10" />
      </svg>
    ),
  },
  {
    href: "/admin",
    label: "Organizaciones",
    roles: ["admin"],
    icon: (
      <svg {...iconProps}>
        <path d="M12 3.5 19.5 6v5.5c0 4.4-3.1 7.6-7.5 9-4.4-1.4-7.5-4.6-7.5-9V6L12 3.5Z" />
        <path d="m9 12 2.2 2.2L15.5 10" />
      </svg>
    ),
  },
  {
    href: "/org",
    label: "Mis bóvedas",
    roles: ["ong", "admin"],
    icon: (
      <svg {...iconProps}>
        <rect x="3.5" y="5" width="17" height="14" rx="2" />
        <circle cx="12" cy="12" r="3" />
        <path d="M12 9v-.5M12 15.5V15" />
      </svg>
    ),
  },
  {
    href: "/org/crear",
    label: "Crear bóveda",
    roles: ["ong", "admin"],
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 8v8M8 12h8" />
      </svg>
    ),
  },
  {
    href: "/beneficiario",
    label: "Mis apoyos",
    roles: ["beneficiario"],
    publicItem: true,
    icon: (
      <svg {...iconProps}>
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
      </svg>
    ),
  },
];

const PUBLIC_PATHS = new Set(["/", "/login"]);

function Logo() {
  return (
    <>
      <Image
        src="/logos/isotipo-arka-256.png"
        alt=""
        width={36}
        height={36}
        loading="eager"
        className="h-9 w-9 shrink-0"
      />
      <span className="font-display text-xl font-semibold tracking-tight">
        ARKA
      </span>
      <span
        className="badge badge-sm badge-soft badge-warning text-[0.625rem] font-semibold"
        title="Estás en el entorno de prueba: los montos no son dinero real."
      >
        Modo prueba
      </span>
    </>
  );
}

function NavbarInner() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, email, logout } = useArkaAuth();
  const { connected, address, disconnectWallet } = useDevnetSigner();
  const [signingOut, setSigningOut] = useState(false);
  const [disconnectingWallet, setDisconnectingWallet] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const hasSession = isAuthenticated || connected;
  const { role, needsOnboarding } = useArkaRole();
  const homeHref = hasSession ? homeForRole(role, needsOnboarding) : "/";

  // Cierra el panel móvil con Escape y bloquea el scroll mientras está abierto.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  const handleDisconnectWallet = async () => {
    setDisconnectingWallet(true);
    setSignOutError(null);
    try {
      await disconnectWallet();
    } catch {
      setSignOutError("No se pudo desconectar tu billetera. Inténtalo de nuevo.");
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
      setMobileOpen(false);
      router.push("/login");
    } catch {
      setSignOutError("No se pudo cerrar la sesión. Inténtalo de nuevo.");
    } finally {
      setSigningOut(false);
    }
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/org") {
      return pathname === "/org" || /^\/vault\/[^/]+$/.test(pathname);
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const visibleItems: Pick<NavItem, "href" | "label" | "icon">[] = !hasSession
    ? NAV_ITEMS.filter((item) => item.publicItem)
    : needsOnboarding
      ? [
          {
            href: ONBOARDING_PATH,
            label: "Elegir mi perfil",
            icon: NAV_ITEMS[0].icon,
          },
        ]
      : NAV_ITEMS.filter((item) => role !== null && item.roles.includes(role));

  const initial = (email ?? "?").charAt(0).toUpperCase();

  // La portada y el login usan una barra superior simple, sin barra lateral.
  if (PUBLIC_PATHS.has(pathname)) {
    return (
      <header className="w-full border-b border-base-300 bg-base-100">
        <nav
          aria-label="Navegación principal"
          className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6"
        >
          <Link href="/" className="inline-flex min-h-11 items-center gap-2.5">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            {pathname !== "/login" && !hasSession && (
              <Link
                href="/beneficiario"
                className="btn btn-ghost hidden min-h-11 px-3 text-sm text-base-content/75 sm:inline-flex"
              >
                Mis apoyos
              </Link>
            )}
            {hasSession ? (
              <Link href={homeHref} className="btn btn-primary min-h-11 px-4 text-sm">
                Ir a mi panel
              </Link>
            ) : pathname === "/login" ? (
              <Link
                href="/"
                className="btn btn-ghost min-h-11 px-3 text-sm text-base-content/75"
              >
                ← Volver al inicio
              </Link>
            ) : (
              <Link href="/login" className="btn btn-primary min-h-11 px-4 text-sm">
                Iniciar sesión
              </Link>
            )}
          </div>
        </nav>
      </header>
    );
  }

  return (
    <>
      {/* Barra superior solo en móvil */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-base-300 bg-base-100 px-4 py-2 lg:hidden">
        <Link
          href={homeHref}
          className="inline-flex min-h-11 items-center gap-2.5"
        >
          <Logo />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-expanded={mobileOpen}
          aria-controls="arka-sidebar"
          className="btn btn-ghost btn-square min-h-11"
        >
          <span className="sr-only">Abrir menú</span>
          <svg {...iconProps} className="h-6 w-6">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
      </header>

      {/* Fondo oscuro del panel móvil */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-neutral/40 lg:hidden"
        />
      )}

      <aside
        id="arka-sidebar"
        aria-label="Barra lateral"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-base-300 bg-base-100 transition-[transform,visibility] duration-200 lg:visible lg:w-64 lg:translate-x-0 ${
          mobileOpen ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-4">
          <Link
            href={homeHref}
            onClick={() => setMobileOpen(false)}
            className="inline-flex min-h-11 items-center gap-2.5"
          >
            <Logo />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="btn btn-ghost btn-square btn-sm min-h-11 lg:hidden"
          >
            <span className="sr-only">Cerrar menú</span>
            <svg {...iconProps}>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-3">
          <ul className="space-y-1">
            {visibleItems.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-field px-3 text-sm transition-colors ${
                      active
                        ? "bg-primary/10 font-semibold text-primary"
                        : "text-base-content/75 hover:bg-base-200 hover:text-base-content"
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-3 border-t border-base-300 p-4">
          {signOutError && (
            <p role="alert" className="text-xs text-error">
              {signOutError}
            </p>
          )}

          {hasSession && connected && address && (
            <div className="rounded-field border border-base-300 bg-base-200 p-3 text-xs">
              <p className="flex items-center gap-1.5 font-medium" title={address}>
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success" />
                <span className="sr-only">Billetera conectada: {address}</span>
                <span aria-hidden="true">
                  Billetera conectada ·{" "}
                  <span className="font-mono">{shortenAddress(address)}</span>
                </span>
              </p>
              <button
                type="button"
                onClick={() => void handleDisconnectWallet()}
                disabled={disconnectingWallet}
                className="mt-2 font-semibold text-base-content/70 underline underline-offset-4 hover:text-base-content disabled:opacity-50"
              >
                {disconnectingWallet ? "Desconectando..." : "Desconectar"}
              </button>
            </div>
          )}

          {isAuthenticated && (
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-content"
              >
                {initial}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-base-content/60">
                  {role ? ROLE_LABEL[role] : "Sesión iniciada"}
                </p>
                {email && (
                  <p className="truncate text-sm font-medium" title={email}>
                    {email}
                  </p>
                )}
              </div>
            </div>
          )}

          {hasSession ? (
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={signingOut}
              aria-label={email ? `Cerrar sesión de ${email}` : "Cerrar sesión"}
              className="btn btn-outline min-h-11 w-full border-base-300 text-sm"
            >
              {signingOut ? "Saliendo..." : "Cerrar sesión"}
            </button>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="btn btn-primary min-h-11 w-full text-sm"
            >
              Iniciar sesión
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}

export function Navbar() {
  return (
    <Suspense
      fallback={
        <header className="h-15 w-full border-b border-base-300 bg-base-100 lg:hidden" />
      }
    >
      <NavbarInner />
    </Suspense>
  );
}

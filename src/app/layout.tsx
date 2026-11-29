import type { Metadata } from "next";
import { AppProviders } from "@/providers/AppProviders";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ARKA — Protección Financiera Programable",
    template: "%s · ARKA",
  },
  description:
    "Reserva tus ahorros en USDC y protege a tu familia o beneficiarios ante eventos climáticos en Solana Devnet.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" data-theme="arka" className="h-full antialiased">
      <body className="flex min-h-dvh flex-col bg-base-200 font-sans text-base-content antialiased">
        <a
          href="#main"
          className="sr-only z-50 m-3 self-start rounded-field bg-primary px-4 py-2 text-sm font-semibold text-primary-content focus:not-sr-only"
        >
          Saltar al contenido principal
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

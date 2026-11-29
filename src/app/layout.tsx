import type { Metadata } from "next";
import { AppProviders } from "@/providers/AppProviders";
import "./globals.css";

export const metadata: Metadata = {
  title: "ARKA — Protección Financiera Programable",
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
      <body className="min-h-full flex flex-col bg-base-200 text-base-content font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

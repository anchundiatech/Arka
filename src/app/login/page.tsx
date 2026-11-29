"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useArkaAuth } from "@/hooks/useArkaAuth";
import { EmailLoginForm } from "@/components/auth/EmailLoginForm";
import { Navbar } from "@/components/ui/Navbar";

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated } = useArkaAuth();

  useEffect(() => {
    if (isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, router]);

  return (
    <div className="flex min-h-screen flex-col bg-base-200">
      <Navbar />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <section className="rounded-xl border border-base-300 bg-base-100 p-6 sm:p-8">
          <div className="mb-6">
            <span className="inline-block rounded bg-base-200 px-2.5 py-1 font-mono text-xs font-medium text-slate-700">
              Solana Devnet · USDC
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-base-content">
              Ingresa a ARKA
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              Reserva ahorros en USDC para emergencias climáticas y habilita el
              cobro cuando se cumpla la condición meteorológica configurada.
            </p>
          </div>

          <EmailLoginForm />
        </section>
      </main>
    </div>
  );
}

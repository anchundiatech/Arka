"use client";

import { useState } from "react";

const THRESHOLD_MM = 120;
const VAULT_USDC = 10000;
const FAMILIES_COUNT = 25;
const PAYOUT_PER_FAMILY = VAULT_USDC / FAMILIES_COUNT;

export function ElNinoSimulator() {
  const [rainfallMm, setRainfallMm] = useState(65);
  const isTriggered = rainfallMm >= THRESHOLD_MM;

  return (
    <aside
      aria-label="Simulador interactivo de bóveda ante el fenómeno de El Niño"
      className="ruled-paper rounded-box border border-base-300 bg-base-100 p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow">Demostración interactiva · Prueba cómo funciona</p>
        <span
          className={`badge badge-sm font-mono text-[11px] font-semibold ${
            isTriggered
              ? "badge-accent text-accent-content"
              : "badge-outline border-base-300 text-base-content/75"
          }`}
        >
          {isTriggered ? "EMERGENCIA ACTIVADA" : "EN RESGUARDO"}
        </span>
      </div>

      <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight">
        Bóveda Valle del Piura · US$ {VAULT_USDC.toLocaleString("es-PE")}
      </h2>
      <p className="mt-1 text-sm text-base-content/70">
        Fondo comunitario preparado antes de la temporada de lluvias para{" "}
        <span className="font-semibold text-base-content">
          {FAMILIES_COUNT} familias agricultoras
        </span>
        .
      </p>

      <div className="mt-5 rounded-box border border-base-300 bg-base-200/70 p-4">
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor="el-nino-rainfall"
            className="text-xs font-semibold uppercase tracking-wider text-base-content/80"
          >
            Lluvia acumulada (7 días)
          </label>
          <span className="tabular font-mono text-lg font-bold text-primary">
            {rainfallMm} mm
          </span>
        </div>

        <input
          id="el-nino-rainfall"
          type="range"
          min={20}
          max={220}
          step={5}
          value={rainfallMm}
          onChange={(e) => setRainfallMm(Number(e.target.value))}
          className="range range-primary range-sm mt-3 w-full"
        />

        <div className="mt-1.5 flex justify-between font-mono text-[11px] text-base-content/60">
          <span>20 mm (normal)</span>
          <span className="font-semibold text-accent">
            Límite: {THRESHOLD_MM} mm
          </span>
          <span>220 mm (El Niño)</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRainfallMm(65)}
            className={`btn btn-xs ${
              !isTriggered ? "btn-neutral" : "btn-outline border-base-300"
            }`}
          >
            Temporada normal (65 mm)
          </button>
          <button
            type="button"
            onClick={() => setRainfallMm(180)}
            className={`btn btn-xs ${
              isTriggered ? "btn-accent" : "btn-outline border-accent text-accent"
            }`}
          >
            Simular inundación El Niño (180 mm)
          </button>
        </div>
      </div>

      <ol className="mt-5 divide-y divide-base-300 border-y border-base-300 text-sm">
        <li className="flex items-start justify-between gap-3 py-3">
          <div>
            <p className="font-semibold">1. Medición de lluvia</p>
            <p className="text-xs text-base-content/70">
              {isTriggered
                ? `Se registraron ${rainfallMm} mm: supera el límite de ${THRESHOLD_MM} mm.`
                : `Vigilando la lluvia: ${rainfallMm} mm, por debajo del límite de ${THRESHOLD_MM} mm.`}
            </p>
          </div>
          <span
            className={`font-mono text-xs font-semibold ${
              isTriggered ? "text-success" : "text-base-content/50"
            }`}
          >
            {isTriggered ? "CONFIRMADO" : "VIGILANDO"}
          </span>
        </li>

        <li className="flex items-start justify-between gap-3 py-3">
          <div>
            <p className="font-semibold">2. Activación automática</p>
            <p className="text-xs text-base-content/70">
              {isTriggered
                ? "La bóveda se libera sola, sin trámites ni intermediarios."
                : "El dinero queda resguardado hasta que ocurra la emergencia."}
            </p>
          </div>
          <span
            className={`font-mono text-xs font-semibold ${
              isTriggered ? "text-success" : "text-base-content/50"
            }`}
          >
            {isTriggered ? "LIBERADO" : "RESGUARDADO"}
          </span>
        </li>

        <li className="flex items-start justify-between gap-3 py-3">
          <div>
            <p className="font-semibold">3. Ayuda directa al agricultor</p>
            <p className="text-xs text-base-content/70">
              {isTriggered
                ? `Cada familia puede cobrar US$ ${PAYOUT_PER_FAMILY} para volver a sembrar.`
                : `Reserva lista: US$ ${PAYOUT_PER_FAMILY} asignados por familia.`}
            </p>
          </div>
          <span
            className={`tabular font-mono text-xs font-semibold ${
              isTriggered ? "text-primary" : "text-base-content/50"
            }`}
          >
            {isTriggered ? `US$ ${PAYOUT_PER_FAMILY} LISTOS` : "EN RESERVA"}
          </span>
        </li>
      </ol>
    </aside>
  );
}

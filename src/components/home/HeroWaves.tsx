/**
 * Fondo decorativo de olas en movimiento para la cabecera de la portada.
 * Cada capa es un SVG del doble de ancho cuyo trazado se repite cada mitad,
 * así que desplazarlo un -50 % en bucle da un movimiento continuo sin saltos.
 * La animación se desactiva con `prefers-reduced-motion`.
 */

// Trazado periódico: la forma de 0–1440 es idéntica a la de 1440–2880.
const WAVE_PATH =
  "M0 60 C 240 100 480 20 720 60 C 960 100 1200 20 1440 60 " +
  "C 1680 100 1920 20 2160 60 C 2400 100 2640 20 2880 60 L 2880 160 L 0 160 Z";

const LAYERS = [
  { className: "fill-primary-content/10", duration: "26s", offset: "bottom-10", height: "h-40" },
  { className: "fill-primary-content/15", duration: "18s", offset: "bottom-4", height: "h-32", reverse: true },
  { className: "fill-base-200", duration: "12s", offset: "-bottom-px", height: "h-24" },
];

const WAVE_CSS = `
@keyframes arka-wave { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.arka-wave { animation-name: arka-wave; animation-timing-function: linear; animation-iteration-count: infinite; }
@media (prefers-reduced-motion: reduce) { .arka-wave { animation: none; } }
`;

export function HeroWaves() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-48 overflow-hidden">
      <style>{WAVE_CSS}</style>
      {LAYERS.map((layer) => (
        <svg
          key={layer.duration}
          viewBox="0 0 2880 160"
          preserveAspectRatio="none"
          className={`arka-wave absolute left-0 w-[200%] ${layer.offset} ${layer.height} ${layer.className}`}
          style={{
            animationDuration: layer.duration,
            animationDirection: layer.reverse ? "reverse" : "normal",
          }}
        >
          <path d={WAVE_PATH} />
        </svg>
      ))}
    </div>
  );
}

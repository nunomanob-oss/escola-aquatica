import React from "react";
import { Check } from "lucide-react";

// Vista aérea da piscina, desenhada em SVG: uma pista por nível.
// O nadador de cada pista avança conforme a cobertura dos conteúdos desse nível.
// Em ecrãs estreitos a piscina roda 90° (pistas na vertical) para caberem todas.

const LEN = 1000; // comprimento da piscina (eixo das pistas)
const WID = 560; // largura total (todas as pistas)
const WALL = 34; // borda/cais à volta da água
const START = WALL + 46; // onde o nadador começa
const END = LEN - WALL - 60; // onde chega com 100%

export function laneGeometry(count) {
  const inner = WID - WALL * 2;
  const lane = inner / Math.max(1, count);
  return { lane, center: (i) => WALL + lane * (i + 0.5), edge: (i) => WALL + lane * i };
}

// Converte (x ao longo da pista, y entre pistas) para percentagens no contentor.
export function toPercent(x, y, vertical) {
  return vertical
    ? { left: ((WID - y) / WID) * 100, top: (x / LEN) * 100 }
    : { left: (x / LEN) * 100, top: (y / WID) * 100 };
}

export const progressX = (t) => START + Math.min(1, Math.max(0, t)) * (END - START);

function Floor({ count, selected }) {
  const { lane, center, edge } = laneGeometry(count);
  const tiles = [];
  for (let x = WALL; x < LEN - WALL; x += 20) tiles.push(<line key={`tx${x}`} x1={x} y1={WALL} x2={x} y2={WID - WALL} />);
  for (let y = WALL; y < WID - WALL; y += 20) tiles.push(<line key={`ty${y}`} x1={WALL} y1={y} x2={LEN - WALL} y2={y} />);
  return (
    <>
      <defs>
        <linearGradient id="pool-water" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1a6f8c" />
          <stop offset="0.55" stopColor="#0f4a66" />
          <stop offset="1" stopColor="#0a2f48" />
        </linearGradient>
        <radialGradient id="pool-vignette" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#020b14" stopOpacity="0.65" />
        </radialGradient>
        <linearGradient id="pool-selected" x1="0" x2="1">
          <stop offset="0" stopColor="#7fd4ff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#7fd4ff" stopOpacity="0.04" />
        </linearGradient>
      </defs>

      {/* Cais e borda */}
      <rect x="0" y="0" width={LEN} height={WID} rx="18" fill="#1b2a36" />
      <rect x="8" y="8" width={LEN - 16} height={WID - 16} rx="12" fill="#2a3d4b" />
      <rect x={WALL - 6} y={WALL - 6} width={LEN - WALL * 2 + 12} height={WID - WALL * 2 + 12} rx="6" fill="#d7e6ef" opacity="0.28" />

      {/* Água e azulejos */}
      <rect x={WALL} y={WALL} width={LEN - WALL * 2} height={WID - WALL * 2} fill="url(#pool-water)" />
      <g stroke="#9fe0ff" strokeOpacity="0.07" strokeWidth="1">{tiles}</g>

      {/* Pista selecionada (contorno luminoso, como o "Stand 07" do vídeo) */}
      {selected >= 0 && (
        <rect
          x={WALL + 2}
          y={edge(selected) + 2}
          width={LEN - WALL * 2 - 4}
          height={lane - 4}
          fill="url(#pool-selected)"
          stroke="#bfe9ff"
          strokeOpacity="0.85"
          strokeWidth="1.5"
          className="piscina-lane-glow"
        />
      )}

      {/* Linhas pretas no fundo, com o T junto às paredes */}
      <g fill="#06263a" opacity="0.75">
        {Array.from({ length: count }, (_, i) => {
          const cy = center(i);
          const w = Math.min(8, lane * 0.18);
          return (
            <g key={i}>
              <rect x={WALL + 60} y={cy - w / 2} width={LEN - WALL * 2 - 120} height={w} rx={w / 2} />
              <rect x={WALL + 58} y={cy - lane * 0.22} width={w} height={lane * 0.44} rx={w / 2} />
              <rect x={LEN - WALL - 58 - w} y={cy - lane * 0.22} width={w} height={lane * 0.44} rx={w / 2} />
            </g>
          );
        })}
      </g>

      {/* Marcas dos 5 m e 15 m */}
      <g stroke="#e6f6ff" strokeOpacity="0.18" strokeDasharray="2 6">
        <line x1={WALL + 110} y1={WALL} x2={WALL + 110} y2={WID - WALL} />
        <line x1={LEN - WALL - 110} y1={WALL} x2={LEN - WALL - 110} y2={WID - WALL} />
      </g>

      {/* Separadores de pista (bóias) */}
      {Array.from({ length: count - 1 }, (_, i) => {
        const y = edge(i + 1);
        return (
          <g key={`rope${i}`}>
            <line x1={WALL} y1={y} x2={LEN - WALL} y2={y} stroke="#e8f6ff" strokeOpacity="0.55" strokeWidth="3.2" strokeDasharray="5 3" />
            <line x1={WALL} y1={y} x2={WALL + 70} y2={y} stroke="#7fd4ff" strokeWidth="3.2" strokeDasharray="5 3" />
            <line x1={LEN - WALL - 70} y1={y} x2={LEN - WALL} y2={y} stroke="#7fd4ff" strokeWidth="3.2" strokeDasharray="5 3" />
          </g>
        );
      })}

      {/* Blocos de partida */}
      {Array.from({ length: count }, (_, i) => (
        <rect key={`blk${i}`} x={6} y={center(i) - Math.min(14, lane * 0.32)} width={WALL - 10} height={Math.min(28, lane * 0.64)} rx="4" fill="#dfe9ef" opacity="0.55" />
      ))}

      <rect x={WALL} y={WALL} width={LEN - WALL * 2} height={WID - WALL * 2} fill="url(#pool-vignette)" />
    </>
  );
}

// Nadador visto de cima: touca, ombros e braços. Leve ondulação na água.
function Swimmer({ x, y, size, active }) {
  return (
    <g transform={`translate(${x} ${y})`} className="piscina-swimmer">
      <ellipse cx="-14" cy="0" rx={size * 1.5} ry={size * 0.55} fill="#e6f6ff" opacity="0.14" />
      <path
        d={`M${-size * 1.6} ${-size * 0.4} Q0 ${-size * 1.05} ${size * 0.9} ${-size * 0.95} M${-size * 1.6} ${size * 0.4} Q0 ${size * 1.05} ${size * 0.9} ${size * 0.95}`}
        stroke={active ? "#e6f6ff" : "#c8dbe6"}
        strokeOpacity="0.8"
        strokeWidth={size * 0.28}
        strokeLinecap="round"
        fill="none"
      />
      <ellipse cx={-size * 0.6} cy="0" rx={size * 0.75} ry={size * 0.6} fill="#2e4d63" />
      <circle cx={size * 0.35} cy="0" r={size * 0.5} fill={active ? "#7fd4ff" : "#1B3A5C"} stroke="#e6f6ff" strokeWidth="1.2" />
    </g>
  );
}

export default function PoolScene({ lanes, selected, onSelect, vertical, metric, formatMetric }) {
  const count = lanes.length || 1;
  const { lane, center } = laneGeometry(count);
  const swimmerSize = Math.min(11, lane * 0.26);
  const vbW = vertical ? WID : LEN;
  const vbH = vertical ? LEN : WID;

  return (
    <div className="relative w-full" style={{ aspectRatio: `${vbW} / ${vbH}` }}>
      <svg viewBox={`0 0 ${vbW} ${vbH}`} className="absolute inset-0 w-full h-full" role="img" aria-label="Vista aérea da piscina com uma pista por nível">
        <g transform={vertical ? `translate(${WID} 0) rotate(90)` : undefined}>
          <Floor count={count} selected={selected} />
          {lanes.map((l, i) => (
            <Swimmer key={l.code} x={progressX(l.coverage)} y={center(i)} size={swimmerSize} active={i === selected} />
          ))}
        </g>
      </svg>

      {/* Reflexos da água (textura gerada uma vez, só a posição anima) */}
      <div className="piscina-caustics pointer-events-none absolute" style={causticsBox(vertical)} />

      {/* Etiquetas clicáveis de cada pista */}
      {lanes.map((l, i) => {
        const tagX = vertical
          ? Math.min(progressX(l.coverage) + 22, LEN - WALL - 40)
          : Math.min(progressX(l.coverage) + 26, LEN - WALL - 150);
        const pos = toPercent(tagX, center(i), vertical);
        const isOn = i === selected;
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => onSelect(i)}
            className={`piscina-tag absolute z-10 flex items-center gap-1 whitespace-nowrap rounded-full border py-0.5 ${vertical ? "px-1 text-[9px]" : "px-2 text-[11px]"} font-semibold backdrop-blur-md transition-all duration-300 ${
              isOn
                ? "bg-sky-200 text-[#06243a] border-white shadow-lg shadow-sky-300/40 scale-105"
                : "bg-[#0b2234]/60 text-sky-50 border-white/15 hover:bg-[#0b2234]/85"
            }`}
            style={{
              left: `${pos.left}%`,
              top: `${pos.top}%`,
              transform: vertical ? "translate(-50%, 0)" : "translate(0, -50%)",
              animationDelay: `${300 + i * 60}ms`,
            }}
            aria-pressed={isOn}
            aria-label={`Pista ${l.code}: ${formatMetric(l, metric)}`}
          >
            {isOn && !vertical && <Check className="w-3 h-3" />}
            <span>{vertical ? shortCode(l.code) : l.code}</span>
            {!vertical && <span className={isOn ? "text-[#06243a]/70" : "text-sky-100/60"}>· {formatMetric(l, metric)}</span>}
          </button>
        );
      })}
    </div>
  );
}

// Etiquetas curtas para as pistas estreitas do telemóvel ("Bebés 1" -> "Bé1", "Avançado" -> "Av").
export function shortCode(code) {
  if (code.startsWith("Bebés")) return `Bé${code.slice(-1)}`;
  if (code === "Avançado") return "Av";
  return code;
}

function causticsBox(vertical) {
  const a = (WALL / LEN) * 100;
  const b = (WALL / WID) * 100;
  return vertical
    ? { left: `${b}%`, right: `${b}%`, top: `${a}%`, bottom: `${a}%` }
    : { left: `${a}%`, right: `${a}%`, top: `${b}%`, bottom: `${b}%` };
}

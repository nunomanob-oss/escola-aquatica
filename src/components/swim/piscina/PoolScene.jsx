import React from "react";
import { Check } from "lucide-react";

// Vista aérea da piscina, desenhada em SVG: uma pista por nível.
// O nadador de cada pista avança conforme a cobertura dos conteúdos desse nível.
// Em ecrãs estreitos a piscina roda 90° (pistas na vertical) para caberem todas.

const LEN = 1000; // comprimento da piscina (eixo das pistas)
const WID = 560; // largura total (todas as pistas)
const WALL = 34; // borda/cais à volta da água
const START = WALL + 64; // onde o nadador começa (pés junto à parede)
const END = LEN - WALL - 60; // onde chega com 100%

// Piscina de 25 m: distâncias em unidades do desenho.
const METRE = (LEN - WALL * 2) / 25;
const M5 = METRE * 5;
const M15 = METRE * 15;

export const ROPE_COLORS = { green: "#2bb24c", blue: "#1f6fd1", yellow: "#f5cc2a", red: "#e23b3b", marker: "#ffffff" };

// Cor da raia i (0 = a mais perto de uma das paredes laterais), entre `ropes` raias.
// Regra para 8 pistas: verde nas exteriores, azul nas 2 seguintes, amarelo ao centro; aqui em espelho.
export function ropeColor(i, ropes) {
  const fromSide = Math.min(i, ropes - 1 - i);
  if (fromSide === 0) return "green";
  if (fromSide <= 2) return "blue";
  return "yellow";
}

// Cor da touca de cada nível (esquema do clube); Avançado é verde.
export const CAP_COLORS = {
  "Bebés 1": "#f06bb4", // rosa
  "Bebés 2": "#9fc3ef", // azul bebé
  A1: "#ffffff", // branca
  "A1+": "#ffe11a", // amarela
  A2: "#ff8a1c", // laranja
  "A2+": "#e8211f", // vermelha
  B1: "#9a9a9a", // cinzenta
  B2: "#3f6fd6", // azul
  C: "#13285a", // azul escura
  D: "#111111", // preta
  "Avançado": "#2fa84f", // verde
};
export const capColor = (code) => CAP_COLORS[code] || "#1B3A5C";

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

      {/* Linhas dos 5 m (bandeirolas de costas) */}
      <g stroke="#e6f6ff" strokeOpacity="0.18" strokeDasharray="2 6">
        <line x1={WALL + M5} y1={WALL} x2={WALL + M5} y2={WID - WALL} />
        <line x1={LEN - WALL - M5} y1={WALL} x2={LEN - WALL - M5} y2={WID - WALL} />
      </g>

      {/* Separadores de pista (raias) com as cores das regras da World Aquatics:
          verde nas raias exteriores, azul a seguir, amarelo ao centro; boias vermelhas nos 5 m
          de cada parede e uma boia diferente aos 15 m. */}
      {Array.from({ length: count - 1 }, (_, i) => {
        const y = edge(i + 1);
        const color = ROPE_COLORS[ropeColor(i, count - 1)];
        const floats = { strokeWidth: 4.2, strokeDasharray: "5 2.5", strokeLinecap: "round" };
        return (
          <g key={`rope${i}`}>
            <line x1={WALL} y1={y} x2={LEN - WALL} y2={y} stroke={color} {...floats} />
            <line x1={WALL} y1={y} x2={WALL + M5} y2={y} stroke={ROPE_COLORS.red} {...floats} />
            <line x1={LEN - WALL - M5} y1={y} x2={LEN - WALL} y2={y} stroke={ROPE_COLORS.red} {...floats} />
            <line x1={WALL + M15 - 6} y1={y} x2={WALL + M15 + 6} y2={y} stroke={ROPE_COLORS.marker} {...floats} />
            <line x1={LEN - WALL - M15 - 6} y1={y} x2={LEN - WALL - M15 + 6} y2={y} stroke={ROPE_COLORS.marker} {...floats} />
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

// Nadador visto de cima, a nadar crol para a direita: touca com óculos, ombros, fato,
// pernas e braços. As duas fases da braçada alternam (animação CSS) para parecer que nada.
const SKIN = "#E3AE8A";
const SKIN_SHADE = "#C98F6C";

function Stroke({ side, u }) {
  // side = -1: braço de cima à frente; side = 1: o outro braço à frente.
  const f = side;
  return (
    <g>
      {/* braço à frente (entrada da mão) */}
      <path d={`M${0.2 * u} ${0.9 * f * u} Q${1.6 * u} ${0.95 * f * u} ${3.1 * u} ${0.5 * f * u}`} stroke={SKIN} strokeWidth={0.5 * u} strokeLinecap="round" fill="none" />
      <ellipse cx={3.25 * u} cy={0.48 * f * u} rx={0.36 * u} ry={0.26 * u} fill={SKIN} />
      {/* braço atrás (fim da puxada, junto à anca) */}
      <path d={`M${0.1 * u} ${-0.95 * f * u} Q${-1 * u} ${-1.35 * f * u} ${-2.1 * u} ${-1.05 * f * u}`} stroke={SKIN_SHADE} strokeWidth={0.48 * u} strokeLinecap="round" fill="none" />
      <ellipse cx={-2.25 * u} cy={-1 * f * u} rx={0.32 * u} ry={0.24 * u} fill={SKIN_SHADE} />
    </g>
  );
}

function Swimmer({ x, y, size, active, label, onClick, cap }) {
  const u = size;
  return (
    <g transform={`translate(${x} ${y})`} className="piscina-swimmer cursor-pointer" onClick={onClick} role="button" aria-label={label}>
      {/* esteira e bolhas */}
      <ellipse cx={-4.6 * u} cy="0" rx={1.9 * u} ry={0.75 * u} fill="#e6f6ff" opacity="0.16" />
      <g fill="#e6f6ff" opacity="0.35">
        <circle cx={-5.4 * u} cy={-0.35 * u} r={0.16 * u} />
        <circle cx={-6 * u} cy={0.25 * u} r={0.12 * u} />
        <circle cx={-4.9 * u} cy={0.45 * u} r={0.1 * u} />
      </g>
      {active && <ellipse cx={-0.4 * u} cy="0" rx={4.6 * u} ry={1.9 * u} fill="none" stroke="#bfe9ff" strokeOpacity="0.7" strokeWidth="1.2" className="piscina-lane-glow" />}

      {/* pernas (batimento alternado) */}
      <g className="piscina-kick">
        <path d={`M${-1.8 * u} ${-0.32 * u} L${-4 * u} ${-0.5 * u}`} stroke={SKIN} strokeWidth={0.55 * u} strokeLinecap="round" />
        <path d={`M${-1.8 * u} ${0.32 * u} L${-3.9 * u} ${0.42 * u}`} stroke={SKIN_SHADE} strokeWidth={0.55 * u} strokeLinecap="round" />
      </g>

      {/* braçada: duas fases que alternam */}
      <g className="piscina-stroke-a"><Stroke side={-1} u={u} /></g>
      <g className="piscina-stroke-b"><Stroke side={1} u={u} /></g>

      {/* tronco: ombros e fato */}
      <ellipse cx={-0.3 * u} cy="0" rx={1.7 * u} ry={1.02 * u} fill={SKIN} />
      <path d={`M${-0.4 * u} ${-0.95 * u} Q${-2.4 * u} ${-0.9 * u} ${-2.1 * u} 0 Q${-2.4 * u} ${0.9 * u} ${-0.4 * u} ${0.95 * u} Q${0.3 * u} 0 ${-0.4 * u} ${-0.95 * u} Z`} fill="#1B3A5C" />
      <path d={`M${-1.4 * u} ${-0.5 * u} L${-1.4 * u} ${0.5 * u}`} stroke="#e23b3b" strokeWidth={0.18 * u} strokeLinecap="round" opacity="0.8" />

      {/* cabeça: touca e elástico dos óculos */}
      <ellipse cx={1.65 * u} cy="0" rx={0.82 * u} ry={0.7 * u} fill={cap} stroke={active ? "#ffffff" : "#0b1620"} strokeOpacity={active ? 1 : 0.45} strokeWidth={active ? 1.6 : 0.8} />
      <path d={`M${2 * u} ${-0.68 * u} Q${1.75 * u} 0 ${2 * u} ${0.68 * u}`} stroke="#0b1620" strokeWidth={0.16 * u} fill="none" opacity="0.7" />
      <ellipse cx={1.25 * u} cy={-0.2 * u} rx={0.28 * u} ry={0.14 * u} fill="#ffffff" opacity="0.35" />
    </g>
  );
}

export default function PoolScene({ lanes, selected, onSelect, vertical, metric, formatMetric }) {
  const count = lanes.length || 1;
  const { lane, center } = laneGeometry(count);
  const swimmerSize = Math.min(10.5, lane * 0.21);
  const vbW = vertical ? WID : LEN;
  const vbH = vertical ? LEN : WID;

  return (
    <div className="relative w-full" style={{ aspectRatio: `${vbW} / ${vbH}` }}>
      <svg viewBox={`0 0 ${vbW} ${vbH}`} className="absolute inset-0 w-full h-full" role="img" aria-label="Vista aérea da piscina com uma pista por nível">
        <g transform={vertical ? `translate(${WID} 0) rotate(90)` : undefined}>
          <Floor count={count} selected={selected} />
          {lanes.map((l, i) => (
            <Swimmer
              key={l.code}
              x={progressX(l.coverage)}
              y={center(i)}
              size={swimmerSize}
              active={i === selected}
              label={`Nadador da pista ${l.code}`}
              cap={capColor(l.code)}
              onClick={() => onSelect(i)}
            />
          ))}
        </g>
      </svg>

      {/* Reflexos da água (textura gerada uma vez, só a posição anima) */}
      <div className="piscina-caustics pointer-events-none absolute" style={causticsBox(vertical)} />

      {/* Etiquetas clicáveis de cada pista */}
      {lanes.map((l, i) => {
        const tagX = vertical
          ? Math.min(progressX(l.coverage) + 44, LEN - WALL - 40)
          : Math.min(progressX(l.coverage) + 46, LEN - WALL - 150);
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
            <span className="w-2 h-2 rounded-full border border-black/30 shrink-0" style={{ background: capColor(l.code) }} aria-hidden="true" />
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

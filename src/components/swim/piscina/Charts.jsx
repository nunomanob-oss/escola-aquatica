import React, { useState } from "react";
import { useCountUp } from "./useCountUp";

// Gráficos simples em SVG para o painel Piscina (sem bibliotecas extra).

export function CountUp({ value, decimals = 0, suffix = "" }) {
  const v = useCountUp(value);
  return (
    <span className="tabular-nums">
      {v.toLocaleString("pt-PT", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}

const DONUT_COLORS = ["#7fd4ff", "#3d8fd1", "#c7e6ff"];

// Anel com o total ao centro e a legenda em percentagem ao lado.
export function Donut({ items, centerLabel }) {
  const total = items.reduce((n, i) => n + i.value, 0) || 1;
  const r = 42;
  const c = 2 * Math.PI * r;
  const gap = 4;
  let offset = 0;
  return (
    <div className="flex items-center gap-5">
      <div className="relative w-32 h-32 shrink-0">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="9" />
          {items.map((item, i) => {
            const len = Math.max(0, (item.value / total) * c - gap);
            const el = (
              <circle
                key={item.key}
                cx="50"
                cy="50"
                r={r}
                fill="none"
                stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={`${len} ${c}`}
                strokeDashoffset={-offset}
                className="piscina-donut-seg"
                style={{ animationDelay: `${i * 140}ms` }}
              />
            );
            offset += (item.value / total) * c;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-light text-white">
            <CountUp value={total} />
          </span>
          <span className="text-[9px] uppercase tracking-[0.18em] text-sky-100/50">{centerLabel}</span>
        </div>
      </div>
      <ul className="space-y-2.5 text-xs">
        {items.map((item, i) => (
          <li key={item.key}>
            <div className="flex items-center gap-1.5 text-sky-100/60">
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
              {item.label}
            </div>
            <div className="pl-3 text-lg font-light text-white">
              <CountUp value={Math.round((item.value / total) * 100)} suffix="%" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Barras por mês; o mês atual fica destacado e mostra o valor numa etiqueta.
export function MonthBars({ series, highlight, unit = "aulas" }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...series.map((p) => p.value));
  const shown = hover ?? highlight;
  return (
    <div className="relative flex items-end gap-1.5 sm:gap-2 h-36 pt-8">
      {series.map((p, i) => {
        const h = p.value ? Math.max(8, (p.value / max) * 82) : 4;
        const isOn = p.month === shown;
        return (
          <button
            key={p.month}
            type="button"
            onMouseEnter={() => setHover(p.month)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(p.month)}
            onBlur={() => setHover(null)}
            className="relative flex-1 h-full flex flex-col justify-end items-center gap-1.5 focus:outline-none"
            aria-label={`${p.month}: ${p.value} ${unit}`}
          >
            {isOn && (
              <span className="absolute -top-7 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap rounded-full bg-sky-300/90 px-2 py-0.5 text-[10px] font-semibold text-[#06243a] shadow-lg shadow-sky-400/30">
                {p.month} · {p.value} {unit}
              </span>
            )}
            <span
              className={`piscina-bar w-full max-w-[14px] rounded-full ${
                isOn ? "bg-gradient-to-t from-sky-500 to-sky-200" : p.value ? "bg-sky-100/25" : "bg-sky-100/10"
              }`}
              style={{ height: `${h}%`, animationDelay: `${i * 45}ms` }}
            />
            <span className={`text-[9px] ${isOn ? "text-sky-100" : "text-sky-100/40"}`}>{p.month}</span>
          </button>
        );
      })}
    </div>
  );
}

// Medidor em meia-lua (como o "Grade A rate" do vídeo).
export function Gauge({ ratio, label }) {
  const r = 40;
  const half = Math.PI * r;
  const v = useCountUp(ratio);
  return (
    <div className="relative w-36 mx-auto">
      <svg viewBox="0 0 100 56" className="w-full" aria-hidden="true">
        <defs>
          <linearGradient id="piscina-gauge" x1="0" x2="1">
            <stop offset="0" stopColor="#3d8fd1" />
            <stop offset="1" stopColor="#c7e6ff" />
          </linearGradient>
        </defs>
        {Array.from({ length: 23 }, (_, i) => {
          const a = Math.PI - (i / 22) * Math.PI;
          return (
            <line
              key={i}
              x1={50 + Math.cos(a) * 47}
              y1={52 - Math.sin(a) * 47}
              x2={50 + Math.cos(a) * 50}
              y2={52 - Math.sin(a) * 50}
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="0.8"
            />
          );
        })}
        <path d="M10 52 A40 40 0 0 1 90 52" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" strokeLinecap="round" />
        <path
          d="M10 52 A40 40 0 0 1 90 52"
          fill="none"
          stroke="url(#piscina-gauge)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${v * half} ${half}`}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <div className="text-2xl font-light text-white tabular-nums">{Math.round(v * 100)}%</div>
        <div className="text-[9px] uppercase tracking-[0.18em] text-sky-100/50">{label}</div>
      </div>
    </div>
  );
}

// Mini-gráfico de linha com área suave e um ponto no fim.
export function Sparkline({ values }) {
  const max = Math.max(1, ...values);
  const w = 120;
  const h = 36;
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * w, h - 3 - (v / max) * (h - 8)]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1] || [0, h];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-9" aria-hidden="true">
      <defs>
        <linearGradient id="piscina-spark" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#7fd4ff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#7fd4ff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w} ${h} L0 ${h} Z`} fill="url(#piscina-spark)" />
      <path d={line} fill="none" stroke="#7fd4ff" strokeWidth="1.4" className="piscina-spark-line" />
      <circle cx={last[0]} cy={last[1]} r="2.6" fill="#e6f6ff" />
    </svg>
  );
}

// Barras verticais finas com bolinha (como o "Crews in the field" do vídeo).
export function Pins({ values, labels }) {
  const max = Math.max(1, ...values);
  return (
    <div className="flex items-end justify-between h-12 gap-1">
      {values.map((v, i) => (
        <div key={labels[i]} className="flex flex-col items-center justify-end h-full flex-1" title={`${labels[i]}: ${v}`}>
          <span className="w-2 h-2 rounded-full border border-sky-100/70 bg-[#0b2234]" />
          <span className="w-px bg-sky-100/40" style={{ height: `${Math.max(10, (v / max) * 80)}%` }} />
        </div>
      ))}
    </div>
  );
}

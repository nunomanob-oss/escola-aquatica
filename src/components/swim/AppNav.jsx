import React, { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { BookOpen, ClipboardCheck, ClipboardList, Layers, LogOut, Shield, Waves } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { logoutAndClear } from "./logout";

const base = "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors";

// Tema azul com vidro (o da página Piscina) em toda a app; o verde antigo fica disponível com theme="green".
const THEMES = {
  green: {
    active: `${base} bg-[#2fe06b] text-[#062b16]`,
    inactive: `${base} bg-[#0d3f22] text-[#d8f0da] hover:bg-[#186a35]`,
    logout: `${base} bg-[#0d3f22] text-[#9bd0a8] hover:bg-[#186a35] hover:text-[#d8f0da] disabled:opacity-60`,
  },
  pool: {
    active: `${base} rounded-full bg-sky-200 text-[#06243a] shadow-lg shadow-sky-300/30`,
    inactive: `${base} rounded-full border border-white/10 bg-white/5 text-sky-100/80 backdrop-blur-md hover:bg-white/10 hover:text-white`,
    logout: `${base} rounded-full border border-white/10 bg-white/5 text-sky-100/60 backdrop-blur-md hover:bg-white/10 hover:text-white disabled:opacity-60`,
  },
};

export default function AppNav({ theme = "pool" }) {
  const { active, inactive, logout: logoutBtn } = THEMES[theme] || THEMES.green;
  const navigate = useNavigate();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    const done = await logoutAndClear();
    if (!done) {
      setLoggingOut(false);
      return;
    }
    await navigate({ to: "/login" });
  };

  return (
    <nav className="flex flex-wrap items-center gap-2 px-4 sm:px-8 pt-6">
      <Link to="/piscina" activeProps={{ className: active }} inactiveProps={{ className: inactive }}>
        <Waves className="w-4 h-4" />
        Piscina
      </Link>
      <Link to="/niveis" activeProps={{ className: active }} inactiveProps={{ className: inactive }}>
        <Layers className="w-4 h-4" />
        Níveis
      </Link>
      <Link to="/biblioteca" activeProps={{ className: active }} inactiveProps={{ className: inactive }}>
        <BookOpen className="w-4 h-4" />
        Biblioteca
      </Link>
      <Link to="/aulas" activeProps={{ className: active }} inactiveProps={{ className: inactive }}>
        <ClipboardList className="w-4 h-4" />
        Aulas
      </Link>
      <Link to="/avaliacoes" activeProps={{ className: active }} inactiveProps={{ className: inactive }}>
        <ClipboardCheck className="w-4 h-4" />
        Avaliações
      </Link>
      {isAdmin ? (
        <Link to="/admin/utilizadores" activeProps={{ className: active }} inactiveProps={{ className: inactive }}>
          <Shield className="w-4 h-4" />
          Admin
        </Link>
      ) : null}
      <button
        type="button"
        onClick={handleLogout}
        disabled={loggingOut}
        className={`${logoutBtn} ml-auto`}
        aria-label="Terminar sessão"
      >
        <LogOut className="w-4 h-4" />
        {loggingOut ? "A sair…" : "Sair"}
      </button>
    </nav>
  );
}

import React from "react";
import { BookOpen, ChevronRight } from "lucide-react";

// Indicação visível de que o cartão abre a descrição do exercício (execução, critérios, erros).
// É só aspeto: o clique é tratado pelo botão do cartão onde está.
export default function HowToHint({ className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-sky-200/25 bg-sky-300/10 px-2.5 py-1 text-[11px] font-semibold text-sky-100 transition-colors group-hover:bg-sky-300/20 group-hover:text-white ${className}`}
    >
      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
      Descrição do exercício
      <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </span>
  );
}

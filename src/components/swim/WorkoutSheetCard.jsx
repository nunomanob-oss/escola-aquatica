import React from "react";
import { CalendarDays, Pencil, Printer, Trash2 } from "lucide-react";
import { formatSheetDate } from "./workoutMeta";
import { useSession } from "@/lib/auth-client";

const actionStyles =
  "flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-lg transition-colors";

// Editar/apagar só aparece ao autor da ficha (ou ao admin); fichas ainda por enviar são do próprio.
export default function WorkoutSheetCard({ sheet, onOpen, onEdit, onDelete }) {
  const { data: session } = useSession();
  const user = session?.user;
  const isLocal = typeof sheet.id === "string" && sheet.id.startsWith("local-");
  const canEdit = isLocal || user?.role === "admin" || (Boolean(sheet.created_by_id) && sheet.created_by_id === user?.id);

  const series = (sheet.sections || []).reduce(
    (total, section) => total + (section.items || []).length,
    0
  );

  return (
    <div className="rounded-3xl glass border border-[#1a4560] p-4 flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-white leading-snug">{sheet.title}</h3>
          <p className="text-[11px] text-[#8fb4cc] mt-1 flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5" />
            Turma {sheet.level_id}
            {sheet.session_date ? ` · ${formatSheetDate(sheet.session_date)}` : ""}
          </p>
        </div>
        {sheet.total_distance > 0 && (
          <span className="text-[11px] font-bold text-[#9fd8ff] whitespace-nowrap">
            {sheet.total_distance} m
          </span>
        )}
      </div>

      {sheet.focus && <p className="text-xs text-[#d6ecf8] mt-2">{sheet.focus}</p>}

      <p className="text-[11px] text-[#8fb4cc] mt-2">
        {(sheet.sections || []).length} blocos · {series} séries
      </p>

      <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-[#1a4560]">
        <button
          onClick={onOpen}
          className={`${actionStyles} glass-chip-on font-semibold hover:bg-[#9fd8ff]/90`}
        >
          <Printer className="w-3.5 h-3.5" />
          Ver e imprimir
        </button>
        {canEdit && (
        <>
        <button
          onClick={onEdit}
          className={`${actionStyles} text-[#d6ecf8] bg-white/5 hover:bg-white/10`}
        >
          <Pencil className="w-3.5 h-3.5" />
          Editar
        </button>
        <button
          onClick={onDelete}
          className={`${actionStyles} text-[#ff9c9c] bg-white/5 hover:bg-white/10`}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Apagar
        </button>
        </>
        )}
      </div>
    </div>
  );
}
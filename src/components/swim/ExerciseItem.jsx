import React from "react";
import { Checkbox } from "@/components/ui/checkbox";

const BADGE_STYLES = {
  SEPT_JAN: "bg-amber-400/15 text-amber-300 border-amber-400/30",
  FEB_JUL: "bg-[#9fd8ff]/15 text-[#9fd8ff] border-[#9fd8ff]/30",
  FULL_YEAR: "bg-violet-400/15 text-violet-300 border-violet-400/30",
  FIRST_WEEK_ONLY: "bg-rose-400/15 text-rose-300 border-rose-400/30",
};

export default function ExerciseItem({ exercise, checked, onToggle }) {
  return (
    <label
      className={`flex items-start gap-3 p-4 rounded-xl border transition-colors duration-150 cursor-pointer select-none ${
        checked ? "bg-sky-300/15 border-sky-200/40 backdrop-blur-xl" : "glass border-white/10 hover:border-sky-200/30"
      }`}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={onToggle}
        className="mt-0.5 w-5 h-5 border-[#8fb4cc] data-[state=checked]:bg-[#9fd8ff] data-[state=checked]:border-[#9fd8ff] data-[state=checked]:text-[#071c2b]"
      />
      <div className="flex-1">
        <p className="text-sm sm:text-base text-white leading-snug">{exercise.title}</p>
        {exercise.period_label && (
          <span
            className={`inline-block mt-2 text-[11px] px-2 py-1 rounded-full border ${
              BADGE_STYLES[exercise.period_type] || "bg-white/10 text-white/70 border-white/20"
            }`}
          >
            {exercise.period_label}
          </span>
        )}
      </div>
    </label>
  );
}
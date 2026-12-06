import React from "react";
import LibraryLevelAccordion from "./LibraryLevelAccordion";
import LibraryExerciseGroups from "./LibraryExerciseGroups";

export default function LibraryContentSection({ content, exercises, levels, onOpenExercise }) {
  const program = exercises.filter((ex) => !ex.is_example);
  const examples = exercises.filter((ex) => ex.is_example);

  return (
    <section>
      <div className="flex items-baseline justify-between gap-3 mb-3 border-b border-[#1a4560] pb-2">
        <h2 className="text-lg sm:text-xl font-semibold text-[#9fd8ff]">{content}</h2>
        <span className="text-[11px] text-[#8fb4cc] whitespace-nowrap">
          {exercises.length} exercícios
        </span>
      </div>

      {program.length > 0 && (
        <LibraryLevelAccordion
          exercises={program}
          levels={levels}
          onOpenExercise={onOpenExercise}
        />
      )}

      {examples.length > 0 && (
        <div
          className={`rounded-2xl border border-dashed border-[#9fd8ff]/35 bg-white/[0.03] backdrop-blur-md p-3 ${
            program.length > 0 ? "mt-4" : ""
          }`}
        >
          <div className="flex items-baseline justify-between gap-3 mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9fd8ff]">
              Exemplos para a aula
            </h3>
            <span className="text-[11px] text-[#8fb4cc] whitespace-nowrap">
              {examples.length} exemplos
            </span>
          </div>
          <LibraryExerciseGroups
            exercises={examples}
            onOpenExercise={onOpenExercise}
            levels={levels}
          />
        </div>
      )}
    </section>
  );
}
import React, { useState } from "react";
import { Play, Plus } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import AddToTrainingDialog from "./AddToTrainingDialog";
import HowToHint from "./HowToHint";

const PERIOD_STYLES = {
  SEPT_JAN: "bg-amber-400/15 text-amber-300 border-amber-400/30",
  FEB_JUL: "bg-[#9fd8ff]/15 text-[#9fd8ff] border-[#9fd8ff]/30",
  FULL_YEAR: "bg-violet-400/15 text-violet-300 border-violet-400/30",
  FIRST_WEEK_ONLY: "bg-rose-400/15 text-rose-300 border-rose-400/30",
};

export default function LibraryExerciseCard({ exercise, onOpen, levels = [] }) {
  const isExample = Boolean(exercise.is_example);
  const [trainingOpen, setTrainingOpen] = useState(false);

  return (
    <>
      <div
        className={`rounded-xl border transition-colors ${
          isExample
            ? "bg-white/[0.03] backdrop-blur-md border-dashed border-[#9fd8ff]/35"
            : "glass border-white/10 hover:border-sky-200/30"
        }`}
      >
        <div className="flex items-center gap-2 px-4 pt-4">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            {isExample ? (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#9fd8ff]/20 text-[#9fd8ff]">
                Exemplo
              </span>
            ) : (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-[#d6ecf8]">
                {exercise.level_id}
              </span>
            )}
            {exercise.period_label && (
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full border ${
                  PERIOD_STYLES[exercise.period_type] || "bg-white/10 text-white/70 border-white/20"
                }`}
              >
                {exercise.period_label}
              </span>
            )}
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setTrainingOpen(true)}
            className="h-7 shrink-0 gap-1 bg-[#9fd8ff] px-2.5 text-[11px] font-semibold text-[#071c2b] hover:bg-[#9fd8ff]/90"
          >
            <Plus className="size-3.5" />
            Treino
          </Button>
        </div>

        <button
          type="button"
          onClick={() => onOpen?.(exercise)}
          className="group w-full text-left p-4 pt-2"
          aria-label={`Descrição do exercício: ${exercise.title}`}
        >
          {exercise.image_diagram && (
            <div className="relative mb-2 rounded-lg overflow-hidden bg-black/20">
              <Image
                src={exercise.image_diagram}
                alt={exercise.title}
                className="w-full aspect-video"
              />
              {exercise.video_url && (
                <span className="absolute top-1.5 right-1.5 flex items-center gap-1 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-[#9fd8ff]">
                  <Play className="w-3 h-3" />
                  Vídeo
                </span>
              )}
            </div>
          )}

          <p className="text-sm sm:text-base text-white leading-snug">{exercise.title}</p>
          <HowToHint className="mt-2.5" />
        </button>
      </div>

      <AddToTrainingDialog
        key={exercise.id}
        exercise={exercise}
        open={trainingOpen}
        onOpenChange={setTrainingOpen}
        levels={levels}
      />
    </>
  );
}

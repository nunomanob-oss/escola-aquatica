import React, { useState } from "react";
import { entities } from "@/lib/entities";
import { Copy, Dumbbell, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import AddToTrainingDialog from "./AddToTrainingDialog";
import AddExerciseDialog from "./AddExerciseDialog";
import { CONTENT_ORDER } from "./exerciseMeta";
import { useSession } from "@/lib/auth-client";
import { toast } from "@/components/ui/use-toast";
import ExerciseInfographic from "./ExerciseInfographic";
import DetailBlock from "./DetailBlock";
import ExerciseFormatBlock from "./ExerciseFormatBlock";
import ExerciseListBlock from "./ExerciseListBlock";
import Demo3DBlock from "./demo3d/Demo3DBlock";
import ProgressionSteps from "./ProgressionSteps";
import { EQUIPMENT_ICONS } from "./exerciseMeta";
import { videoSource } from "@/lib/video-url";


const Block = DetailBlock;

function MediaBlock({ exercise }) {
  // Só YouTube/Vimeo em iframe ou ficheiro de vídeo; outros endereços são ignorados.
  const video = videoSource(exercise.video_url);

  if (!video) {
    // Com ilustração, a falta de vídeo não precisa de aviso.
    if (exercise.image_diagram) return null;
    return <p className="text-[11px] text-[#8fb4cc]">Sem vídeo associado a este exercício.</p>;
  }

  return (
    <div className="aspect-video rounded-xl overflow-hidden bg-black">
      {video.kind === "iframe" ? (
        <iframe
          src={video.src}
          sandbox="allow-scripts allow-same-origin allow-presentation"
          referrerPolicy="strict-origin-when-cross-origin"
          title={exercise.title}
          className="w-full h-full"
          allowFullScreen
        />
      ) : (
        <video
          src={video.src}
          controls
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className="w-full h-full object-cover"
        />
      )}
    </div>
  );
}

// Pode editar/apagar: o autor do exercício ou um admin (o servidor verifica o mesmo).
export function canEditExercise(exercise, user) {
  if (!exercise || !user) return false;
  if (user.role === "admin") return true;
  return Boolean(exercise.created_by_id) && exercise.created_by_id === user.id;
}

export default function ExerciseDetailDialog({ exercise, onClose, levels, onDuplicated, onChanged }) {
  const [trainingOpen, setTrainingOpen] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { data: session } = useSession();

  if (!exercise) return null;

  const canEdit = canEditExercise(exercise, session?.user);

  const handleDelete = async () => {
    if (!window.confirm(`Apagar o exercício "${exercise.title}"? Esta ação não se pode desfazer.`)) return;
    setDeleting(true);
    try {
      await entities.Exercise.delete(exercise.id);
      onClose();
      (onChanged || onDuplicated)?.();
    } catch (error) {
      toast({ title: error?.message || "Não foi possível apagar o exercício.", variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  const styles = exercise.style || [];
  const athleteLevels = exercise.level || [];
  const equipment = exercise.equipment_required || [];
  const focusPoints = exercise.focus_points || [];
  const tags = exercise.tags || [];
  const rating = Number(exercise.difficulty_rating) || 0;

  const handleDuplicate = async () => {
    setDuplicating(true);
    const copy = { ...exercise };
    delete copy.id;
    delete copy.created_date;
    delete copy.updated_date;
    delete copy.created_by_id;

    try {
      await entities.Exercise.create({
        ...copy,
        code: undefined,
        source: null,
        title: `${exercise.title} (personalizado)`,
        is_custom: true,
        is_example: false,
      });
      onClose();
      onDuplicated?.();
    } catch (error) {
      toast({ title: error?.message || "Não foi possível duplicar o exercício.", variant: "destructive" });
    } finally {
      setDuplicating(false);
    }
  };

  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto glass-strong border-white/10 text-white sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-left text-white">{exercise.title}</DialogTitle>
            <DialogDescription className="text-left text-[#8fb4cc]">
              {exercise.code ? `${exercise.code} · ` : ""}
              {exercise.category || "Sem categoria"}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap gap-1.5">
            {styles.map((style) => (
              <span
                key={style}
                className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#9fd8ff]/20 text-[#9fd8ff]"
              >
                {style}
              </span>
            ))}
            {exercise.source === "CFP" &&
              (exercise.turmas || []).map((turma) => (
                <span
                  key={turma}
                  className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-[#d6ecf8]"
                >
                  {turma}
                </span>
              ))}
            {athleteLevels.map((level) => (
              <span
                key={level}
                className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-[#d6ecf8]"
              >
                {level}
              </span>
            ))}
            {exercise.is_custom && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300">
                Personalizado
              </span>
            )}
          </div>

          <MediaBlock exercise={exercise} />

          <Demo3DBlock exercise={exercise} />

          <ExerciseInfographic key={exercise.id} exercise={exercise} />

          {exercise.description && (
            <Block title="Execução Técnica">
              <p className="text-sm text-[#d6ecf8] leading-relaxed whitespace-pre-line">
                {exercise.description}
              </p>
            </Block>
          )}

          {exercise.primary_objective && (
            <Block title="Objetivo Principal">
              <p className="text-sm text-[#d6ecf8] leading-relaxed">
                {exercise.primary_objective}
              </p>
            </Block>
          )}

          {exercise.organization && (
            <Block title="Organização">
              <p className="text-sm text-[#d6ecf8] leading-relaxed">{exercise.organization}</p>
            </Block>
          )}

          <ExerciseFormatBlock exercise={exercise} />

          <ExerciseListBlock title="Passo a Passo" items={exercise.instructions} numbered />

          {exercise.success_criteria && (
            <Block title="Critério de Êxito">
              <p className="text-sm text-[#d6ecf8] leading-relaxed">{exercise.success_criteria}</p>
            </Block>
          )}

          {(exercise.regression || exercise.progression) && (
            <Block title="Regressão e Progressão">
              <ProgressionSteps exercise={exercise} />
            </Block>
          )}

          {exercise.age_adaptation && (
            <Block title="Adaptação à Idade">
              <p className="text-sm text-[#d6ecf8] leading-relaxed">{exercise.age_adaptation}</p>
            </Block>
          )}

          {exercise.common_mistakes && (
            <Block title="Erros Comuns e Correções">
              <p className="text-sm text-[#d6ecf8] leading-relaxed whitespace-pre-line">
                {exercise.common_mistakes}
              </p>
            </Block>
          )}

          {(exercise.coaching_cues || focusPoints.length > 0) && (
            <Block title="Gatilhos do Treinador">
              {exercise.coaching_cues && (
                <p className="text-base font-semibold text-[#9fd8ff] leading-relaxed">
                  {exercise.coaching_cues}
                </p>
              )}
              {focusPoints.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {focusPoints.map((point) => (
                    <li key={point} className="flex gap-2 text-sm text-[#d6ecf8]">
                      <span className="text-[#9fd8ff]">•</span>
                      {point}
                    </li>
                  ))}
                </ul>
              )}
            </Block>
          )}

          <ExerciseListBlock title="Variações" items={exercise.variations} />

          {(equipment.length > 0 || rating > 0) && (
            <Block title="Equipamento e Dificuldade">
              <div className="flex flex-wrap gap-2">
                {equipment.map((item) => {
                  const Icon = EQUIPMENT_ICONS[item] || Dumbbell;
                  return (
                    <span
                      key={item}
                      className="flex items-center gap-1.5 text-[11px] glass px-2 py-1 rounded-full text-[#d6ecf8]"
                    >
                      <Icon className="w-3.5 h-3.5 text-[#9fd8ff]" />
                      {item}
                    </span>
                  );
                })}
              </div>
              {rating > 0 && (
                <div className="flex items-center gap-1 mt-3">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span
                      key={n}
                      className={`w-2 h-2 rounded-full ${
                        n <= rating ? "bg-[#9fd8ff]" : "bg-white/20"
                      }`}
                    />
                  ))}
                  <span className="text-[11px] text-[#8fb4cc] ml-1">Dificuldade {rating}/5</span>
                </div>
              )}
            </Block>
          )}

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-[#8fb4cc]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <Button
              onClick={() => setTrainingOpen(true)}
              className="flex-1 glass-chip-on hover:bg-[#9fd8ff]/90 font-semibold"
            >
              <Plus className="w-4 h-4 mr-1" />
              Adicionar ao Treino
            </Button>
            <Button
              variant="ghost"
              onClick={handleDuplicate}
              disabled={duplicating}
              className="flex-1 text-[#d6ecf8] hover:bg-[#1a4560] hover:text-white"
            >
              <Copy className="w-4 h-4 mr-1" />
              {duplicating ? "A duplicar…" : "Duplicar como personalizado"}
            </Button>
          </div>

          {canEdit && (
            <div className="flex flex-col sm:flex-row gap-2 border-t border-white/10 pt-3">
              <Button
                variant="ghost"
                onClick={() => setEditOpen(true)}
                className="flex-1 text-[#d6ecf8] hover:bg-white/10 hover:text-white"
              >
                <Pencil className="w-4 h-4 mr-1" />
                Editar exercício
              </Button>
              <Button
                variant="ghost"
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 text-rose-300 hover:bg-rose-500/15 hover:text-rose-200"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                {deleting ? "A apagar…" : "Apagar exercício"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {canEdit && (
        <AddExerciseDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          contents={CONTENT_ORDER}
          levels={levels || []}
          exercise={exercise}
          onSaved={() => {
            onClose();
            (onChanged || onDuplicated)?.();
          }}
        />
      )}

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
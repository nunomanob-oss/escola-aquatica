import React, { useEffect, useState } from "react";
import { entities } from "@/lib/entities";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { levelSelectItems, toSelectItems } from "./selectLabels";
import { toast } from "@/components/ui/use-toast";

const ALL_LEVEL = "ALL";
const NEW_SUB = "__new";
const NONE_SUB = "__none";

const PERIODS = [
  { value: "SEPT_JAN", label: "Dar de setembro a janeiro" },
  { value: "FEB_JUL", label: "Dar de fevereiro a julho" },
  { value: "FULL_YEAR", label: "Dar de setembro a julho" },
  { value: "FIRST_WEEK_ONLY", label: "Só na 1.ª semana (até 15 de setembro)" },
];

const fieldStyles = "bg-white/5 border-white/10 text-white placeholder:text-[#8fb4cc]";
const menuStyles = "glass-strong border-white/10 text-white";

// Criar um exercício novo ou, com `exercise`, editar um exercício do próprio professor.
export default function AddExerciseDialog({ open, onOpenChange, contents, levels, onCreated, exercise = null, onSaved }) {
  const editing = Boolean(exercise);
  const [levelId, setLevelId] = useState(ALL_LEVEL);
  const [content, setContent] = useState(contents[0] || "");
  const [subcategories, setSubcategories] = useState([]);
  const [subcategory, setSubcategory] = useState(NONE_SUB);
  const [newSubcategory, setNewSubcategory] = useState("");
  const [title, setTitle] = useState("");
  const [periodType, setPeriodType] = useState("FULL_YEAR");
  const [saving, setSaving] = useState(false);

  const levelItems = levelSelectItems(levels, { includeAll: true, allValue: ALL_LEVEL });
  const contentList =
    exercise?.content && !contents.includes(exercise.content) ? [exercise.content, ...contents] : contents;
  const contentItems = toSelectItems(contentList);
  const periodItems = toSelectItems(PERIODS);
  const subcategoryItems = [
    { value: NONE_SUB, label: "Sem subcategoria" },
    ...toSelectItems(
      exercise?.subcategory && !subcategories.includes(exercise.subcategory)
        ? [exercise.subcategory, ...subcategories]
        : subcategories
    ),
    { value: NEW_SUB, label: "Nova subcategoria…" },
  ];

  useEffect(() => {
    if (!open) return;
    setLevelId(exercise?.level_id || ALL_LEVEL);
    setContent(exercise?.content || contents[0] || "");
    setSubcategory(exercise?.subcategory || NONE_SUB);
    setNewSubcategory("");
    setTitle(exercise?.title || "");
    setPeriodType(exercise?.period_type || "FULL_YEAR");
  }, [open, contents, exercise]);

  useEffect(() => {
    if (!open || !content) return;
    let cancelled = false;
    entities.Exercise.filter({ content }, { distinct: "subcategory", limit: 1000 }).then((res) => {
      if (cancelled) return;
      const list = Array.isArray(res) ? res : res.items || [];
      setSubcategories(list.filter(Boolean).sort());
    });
    return () => {
      cancelled = true;
    };
  }, [open, content]);

  const canSave = Boolean(title.trim() && content);

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    const period = PERIODS.find((p) => p.value === periodType);
    const fields = {
      level_id: levelId,
      content,
      subcategory:
        subcategory === NEW_SUB
          ? newSubcategory.trim() || null
          : subcategory === NONE_SUB
            ? null
            : subcategory || null,
      title: title.trim(),
      period_type: periodType,
      period_label: period ? period.label : null,
      is_example: levelId === ALL_LEVEL,
      is_custom: true,
    };
    try {
      if (editing) {
        const saved = await entities.Exercise.update(exercise.id, fields);
        onOpenChange(false);
        onSaved?.(saved);
      } else {
        const created = await entities.Exercise.create(fields);
        onOpenChange(false);
        onCreated?.(created);
      }
    } catch (error) {
      toast({ title: error?.message || "Não foi possível guardar o exercício.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto glass-strong border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-white">{editing ? "Editar exercício" : "Adicionar exercício"}</DialogTitle>
          <DialogDescription className="text-[#8fb4cc]">
            {editing
              ? "Só tu (e o admin) podes alterar este exercício."
              : "Escolhe a turma e o conteúdo para o exercício ficar na tua biblioteca."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-[#d6ecf8]">Turma</Label>
            <Select items={levelItems} value={levelId} onValueChange={setLevelId}>
              <SelectTrigger className={`${fieldStyles} w-full`}>
                <SelectValue placeholder="Escolhe a turma" />
              </SelectTrigger>
              <SelectContent className={menuStyles}>
                {levelItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[#d6ecf8]">Conteúdo</Label>
            <Select
              items={contentItems}
              value={content}
              onValueChange={(value) => {
                setContent(value);
                setSubcategory(NONE_SUB);
                setNewSubcategory("");
              }}
            >
              <SelectTrigger className={`${fieldStyles} w-full`}>
                <SelectValue placeholder="Escolhe o conteúdo" />
              </SelectTrigger>
              <SelectContent className={menuStyles}>
                {contentItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[#d6ecf8]">Subcategoria</Label>
            <Select items={subcategoryItems} value={subcategory} onValueChange={setSubcategory}>
              <SelectTrigger className={`${fieldStyles} w-full`}>
                <SelectValue placeholder="Sem subcategoria" />
              </SelectTrigger>
              <SelectContent className={menuStyles}>
                {subcategoryItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {subcategory === NEW_SUB && (
              <Input
                value={newSubcategory}
                onChange={(e) => setNewSubcategory(e.target.value)}
                placeholder="Nome da subcategoria"
                className={fieldStyles}
              />
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-[#d6ecf8]">Exercício</Label>
            <Textarea
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              rows={3}
              placeholder="Ex: Pernada de crol com prancha, 4x25m"
              className={fieldStyles}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[#d6ecf8]">Época</Label>
            <Select items={periodItems} value={periodType} onValueChange={setPeriodType}>
              <SelectTrigger className={`${fieldStyles} w-full`}>
                <SelectValue placeholder="Escolhe a época" />
              </SelectTrigger>
              <SelectContent className={menuStyles}>
                {periodItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2 pt-1">
            <Button
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="flex-1 text-[#d6ecf8] hover:bg-[#1a4560] hover:text-white"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              disabled={!canSave || saving}
              className="flex-1 glass-chip-on hover:bg-[#9fd8ff]/90 font-semibold"
            >
              {saving ? "A guardar…" : "Guardar"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
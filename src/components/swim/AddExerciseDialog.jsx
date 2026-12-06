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

const ALL_LEVEL = "ALL";
const NEW_SUB = "__new";
const NONE_SUB = "__none";

const PERIODS = [
  { value: "SEPT_JAN", label: "Dar de setembro a janeiro" },
  { value: "FEB_JUL", label: "Dar de fevereiro a julho" },
  { value: "FULL_YEAR", label: "Dar de setembro a julho" },
  { value: "FIRST_WEEK_ONLY", label: "Só na 1.ª semana (até 15 de setembro)" },
];

const fieldStyles = "bg-[#071c2b] border-[#1a4560] text-white placeholder:text-[#8fb4cc]";
const menuStyles = "bg-[#0f2a3d] border-[#1a4560] text-white";

export default function AddExerciseDialog({ open, onOpenChange, contents, levels, onCreated }) {
  const [levelId, setLevelId] = useState(ALL_LEVEL);
  const [content, setContent] = useState(contents[0] || "");
  const [subcategories, setSubcategories] = useState([]);
  const [subcategory, setSubcategory] = useState(NONE_SUB);
  const [newSubcategory, setNewSubcategory] = useState("");
  const [title, setTitle] = useState("");
  const [periodType, setPeriodType] = useState("FULL_YEAR");
  const [saving, setSaving] = useState(false);

  const levelItems = levelSelectItems(levels, { includeAll: true, allValue: ALL_LEVEL });
  const contentItems = toSelectItems(contents);
  const periodItems = toSelectItems(PERIODS);
  const subcategoryItems = [
    { value: NONE_SUB, label: "Sem subcategoria" },
    ...toSelectItems(subcategories),
    { value: NEW_SUB, label: "Nova subcategoria…" },
  ];

  useEffect(() => {
    if (!open) return;
    setLevelId(ALL_LEVEL);
    setContent(contents[0] || "");
    setSubcategory(NONE_SUB);
    setNewSubcategory("");
    setTitle("");
    setPeriodType("FULL_YEAR");
  }, [open, contents]);

  useEffect(() => {
    if (!open || !content) return;
    let cancelled = false;
    entities.Exercise.filter({ content }, { distinct: "subcategory", limit: 100 }).then((res) => {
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
    const exercise = await entities.Exercise.create({
      level_id: levelId,
      content,
      subcategory:
        subcategory === NEW_SUB
          ? newSubcategory.trim() || undefined
          : subcategory === NONE_SUB
            ? undefined
            : subcategory || undefined,
      title: title.trim(),
      period_type: periodType,
      period_label: period ? period.label : undefined,
      is_example: levelId === ALL_LEVEL,
      is_custom: true,
    });
    setSaving(false);
    onOpenChange(false);
    onCreated(exercise);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto bg-[#0f2a3d] border-[#1a4560] text-white">
        <DialogHeader>
          <DialogTitle className="text-white">Adicionar exercício</DialogTitle>
          <DialogDescription className="text-[#8fb4cc]">
            Escolhe a turma e o conteúdo para o exercício ficar na tua biblioteca.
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
              className="flex-1 bg-[#9fd8ff] text-[#071c2b] hover:bg-[#9fd8ff]/90 font-semibold"
            >
              {saving ? "A guardar…" : "Guardar"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
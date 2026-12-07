import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { saveClassGroup } from "@/server/avaliacoes";
import { levelSelectItems } from "../selectLabels";
import { CRITERION_TYPES, newId } from "./assessmentMeta";

const fieldStyles = "bg-white/5 border-white/10 text-white placeholder:text-[#8fb4cc]";
const menuStyles = "glass-strong border-white/10 text-white";
const NO_LEVEL = "__none__";

const TYPE_ITEMS = Object.entries(CRITERION_TYPES).map(([value, meta]) => ({ value, label: meta.label }));

// Criar ou editar uma turma: nome, nível, época, alunos e critérios.
// Alunos e critérios guardam um id fixo, para que mudar um nome não apague as notas já dadas.
export default function ClassGroupForm({ open, onOpenChange, levels, group, onSaved }) {
  const levelItems = [{ value: NO_LEVEL, label: "Sem nível" }, ...levelSelectItems(levels)];
  const [name, setName] = useState("");
  const [levelCode, setLevelCode] = useState(NO_LEVEL);
  const [season, setSeason] = useState("");
  const [students, setStudents] = useState([]);
  const [criteria, setCriteria] = useState([]);
  const [paste, setPaste] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(group?.name || "");
    setLevelCode(group?.level_id || NO_LEVEL);
    setSeason(group?.season || defaultSeason());
    setStudents(group?.students || []);
    setCriteria(group?.criteria?.length ? group.criteria : [{ id: newId(), label: "", type: "escala" }]);
    setPaste("");
  }, [open, group]);

  const addPasted = () => {
    const names = paste
      .split(/\n|;/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (!names.length) return;
    setStudents((prev) => [...prev, ...names.map((n) => ({ id: newId(), name: n }))]);
    setPaste("");
  };

  const patch = (setter, id, change) =>
    setter((prev) => prev.map((item) => (item.id === id ? { ...item, ...change } : item)));
  const remove = (setter, id) => setter((prev) => prev.filter((item) => item.id !== id));

  const handleSave = async () => {
    const cleanStudents = students.map((s) => ({ ...s, name: s.name.trim() })).filter((s) => s.name);
    const cleanCriteria = criteria.map((c) => ({ ...c, label: c.label.trim() })).filter((c) => c.label);
    if (!name.trim()) {
      toast({ title: "Dá um nome à turma.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const saved = await saveClassGroup({
        data: {
          id: group?.id,
          name: name.trim(),
          level_id: levelCode === NO_LEVEL ? null : levelCode,
          season: season.trim() || null,
          students: cleanStudents,
          criteria: cleanCriteria,
        },
      });
      onOpenChange(false);
      onSaved(saved);
    } catch (error) {
      toast({ title: error?.message || "Não foi possível guardar a turma.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto glass-strong border-white/10 text-white sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-white">{group ? "Editar turma" : "Nova turma"}</DialogTitle>
          <DialogDescription className="text-[#8fb4cc]">
            Os alunos ficam só com o nome. Ninguém além de ti vê esta turma.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-[#d6ecf8]">Nome da turma</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Golfinhos — sábado 10h"
              className={fieldStyles}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[#d6ecf8]">Nível</Label>
              <Select items={levelItems} value={levelCode} onValueChange={setLevelCode}>
                <SelectTrigger className={`${fieldStyles} w-full`}>
                  <SelectValue placeholder="Nível" />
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
              <Label className="text-[#d6ecf8]">Época</Label>
              <Input value={season} onChange={(e) => setSeason(e.target.value)} placeholder="2026/27" className={fieldStyles} />
            </div>
          </div>

          <section className="rounded-2xl glass-inset p-3 space-y-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#9fd8ff]">
              Alunos ({students.length})
            </h4>
            {students.map((student) => (
              <div key={student.id} className="flex gap-2">
                <Input
                  value={student.name}
                  onChange={(e) => patch(setStudents, student.id, { name: e.target.value })}
                  className={`${fieldStyles} h-8 text-sm`}
                  aria-label="Nome do aluno"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(setStudents, student.id)}
                  className="h-8 w-8 shrink-0 text-sky-100/60 hover:text-white hover:bg-white/10"
                  aria-label={`Remover ${student.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            <Textarea
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              rows={3}
              placeholder={"Escreve ou cola os nomes, um por linha"}
              className={`${fieldStyles} text-sm`}
            />
            <Button type="button" onClick={addPasted} disabled={!paste.trim()} className="glass-chip rounded-full h-8 text-xs">
              <Plus className="w-3.5 h-3.5 mr-1" />
              Acrescentar alunos
            </Button>
          </section>

          <section className="rounded-2xl glass-inset p-3 space-y-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#9fd8ff]">
              Critérios a avaliar ({criteria.length})
            </h4>
            {criteria.map((criterion) => (
              <div key={criterion.id} className="flex gap-2">
                <Input
                  value={criterion.label}
                  onChange={(e) => patch(setCriteria, criterion.id, { label: e.target.value })}
                  placeholder="Ex: Respiração lateral no crol"
                  className={`${fieldStyles} h-8 text-sm`}
                  aria-label="Critério"
                />
                <Select
                  items={TYPE_ITEMS}
                  value={criterion.type}
                  onValueChange={(type) => patch(setCriteria, criterion.id, { type })}
                >
                  <SelectTrigger className={`${fieldStyles} h-8 w-40 shrink-0 text-xs`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className={menuStyles}>
                    {TYPE_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(setCriteria, criterion.id)}
                  className="h-8 w-8 shrink-0 text-sky-100/60 hover:text-white hover:bg-white/10"
                  aria-label="Remover critério"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              onClick={() => setCriteria((prev) => [...prev, { id: newId(), label: "", type: "escala" }])}
              className="glass-chip rounded-full h-8 text-xs"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Acrescentar critério
            </Button>
            {group ? (
              <p className="text-[11px] text-[#8fb4cc]">
                Se removeres um aluno ou um critério, as notas dele nas avaliações já feitas deixam de aparecer.
              </p>
            ) : null}
          </section>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-sky-100/80 hover:bg-white/10 hover:text-white">
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving} className="glass-chip-on font-semibold">
              {saving ? "A guardar…" : "Guardar turma"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function defaultSeason() {
  const now = new Date();
  const start = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start}/${String(start + 1).slice(2)}`;
}

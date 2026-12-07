import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ClipboardCheck, Download, FileUp, Lock, Plus, Users } from "lucide-react";
import AppNav from "@/components/swim/AppNav";
import PageBackdrop from "@/components/swim/PageBackdrop";
import ClassGroupForm from "@/components/swim/avaliacoes/ClassGroupForm";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { entities } from "@/lib/entities";
import { userMessage } from "@/components/swim/avaliacoes/assessmentMeta";
import { getClassGroup, listClassGroups, saveAssessment, saveClassGroup } from "@/server/avaliacoes";
import { parseAssessmentWorkbook } from "@/components/swim/avaliacoes/importXlsx";
import { buildManyXlsx, downloadManyXlsx } from "@/components/swim/avaliacoes/exportXlsx";
import DriveButton from "@/components/swim/avaliacoes/DriveButton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function Avaliacoes() {
  const [groups, setGroups] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [importing, setImporting] = useState(null); // turmas lidas do Excel, à espera de confirmação
  const [busy, setBusy] = useState(false);
  const fileInput = useRef(null);

  const load = useCallback(async () => {
    try {
      setGroups(await listClassGroups());
    } catch {
      toast({ title: "Não foi possível carregar as turmas.", variant: "destructive" });
    }
  }, []);

  useEffect(() => {
    entities.Level.list({ limit: 100 })
      .then((res) => setLevels([...(res.items || [])].sort((a, b) => (a.order_index || 0) - (b.order_index || 0))))
      .catch(() => setLevels([]));
    load().finally(() => setLoading(false));
  }, [load]);

  const handleFiles = async (event) => {
    const files = [...(event.target.files || [])];
    event.target.value = "";
    if (!files.length) return;
    try {
      const found = [];
      for (const file of files) found.push(...(await parseAssessmentWorkbook(file, levels)));
      if (!found.length) {
        toast({ title: "Não encontrei turmas nesse Excel (falta a linha Nº Sócio | Aluno).", variant: "destructive" });
        return;
      }
      setImporting(found);
    } catch {
      toast({ title: "Não foi possível ler o ficheiro.", variant: "destructive" });
    }
  };

  const confirmImport = async () => {
    setBusy(true);
    let done = 0;
    try {
      for (const item of importing) {
        const group = await saveClassGroup({ data: item.group });
        if (item.assessment) {
          await saveAssessment({ data: { ...item.assessment, class_group_id: group.id, date: new Date().toISOString().slice(0, 10) } });
        }
        done++;
      }
      toast({ title: `${done} ${done === 1 ? "turma importada" : "turmas importadas"}.` });
      setImporting(null);
    } catch (error) {
      toast({
        title: `Importei ${done} de ${importing.length}. ${userMessage(error, "Erro ao importar.")}`,
        variant: "destructive",
      });
    } finally {
      setBusy(false);
      load();
    }
  };

  // Um ficheiro com uma folha por turma, cada uma com a avaliação mais recente.
  const allItems = async () => {
    const items = [];
    for (const g of groups) {
      const res = await getClassGroup({ data: { id: g.id } });
      items.push({ group: res.group, assessment: res.assessments[0] || null });
    }
    return items;
  };
  const buildAll = async () => buildManyXlsx(await allItems());

  const downloadAll = async () => {
    setBusy(true);
    try {
      await downloadManyXlsx(await allItems());
    } catch {
      toast({ title: "Não foi possível gerar o ficheiro.", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="piscina relative isolate min-h-screen text-white pb-10">
      <PageBackdrop image="/exercicios/BIB-APF-001.webp" />
      <AppNav />

      <header className="px-4 sm:px-8 pt-6 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="page-eyebrow">Escola Aquática</p>
            <h1 className="text-3xl sm:text-4xl page-title text-white">Avaliação de Turmas</h1>
            <p className="text-[#8fb4cc] text-sm mt-1 max-w-xl">
              Cria a turma com os alunos e os critérios a avaliar, preenche a grelha e descarrega-a para o
              Google Sheets
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <input
              ref={fileInput}
              type="file"
              accept=".xlsx"
              multiple
              className="hidden"
              onChange={handleFiles}
            />
            <Button onClick={() => fileInput.current?.click()} className="glass-chip rounded-md flex-1 sm:flex-none">
              <FileUp className="w-4 h-4 mr-1" />
              Importar do Excel
            </Button>
            {groups.length ? (
              <Button onClick={downloadAll} disabled={busy} className="glass-chip rounded-md flex-1 sm:flex-none">
                <Download className="w-4 h-4 mr-1" />
                Descarregar todas
              </Button>
            ) : null}
            {groups.length ? <DriveButton build={buildAll} label="Todas no Drive" /> : null}
            <Button
              onClick={() => setFormOpen(true)}
              className="flex-1 sm:flex-none glass-chip-on hover:bg-[#9fd8ff]/90 font-semibold"
            >
              <Plus className="w-4 h-4 mr-1" />
              Nova turma
            </Button>
          </div>
        </div>
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-sky-100/60">
          <Lock className="w-3.5 h-3.5" />
          Só tu vês as tuas turmas e os nomes dos alunos
        </p>
      </header>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 border-4 border-[#0f2a3d] border-t-[#9fd8ff] rounded-full animate-spin" />
        </div>
      ) : (
        <main className="px-4 sm:px-8 mt-2 max-w-4xl mx-auto w-full">
          {groups.length === 0 ? (
            <p className="text-[#8fb4cc] text-sm py-16 text-center">
              Ainda não tens turmas. Cria a primeira com o botão "Nova turma".
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {groups.map((group, index) => (
                <Link
                  key={group.id}
                  to="/avaliacoes/$turmaId"
                  params={{ turmaId: group.id }}
                  className="piscina-card glass rounded-3xl border border-white/10 p-5 hover:border-sky-200/40 transition-colors"
                  style={{ animationDelay: `${index * 60}ms` }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold text-white">{group.name}</h2>
                    {group.level_id ? (
                      <span className="glass-chip rounded-full px-2.5 py-0.5 text-xs">{group.level_id}</span>
                    ) : null}
                  </div>
                  {group.season ? <p className="text-xs text-[#8fb4cc] mt-0.5">{group.season}</p> : null}
                  <div className="mt-4 flex gap-4 text-sm text-sky-100/80">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-[#9fd8ff]" />
                      {group.students.length} {group.students.length === 1 ? "aluno" : "alunos"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ClipboardCheck className="w-4 h-4 text-[#9fd8ff]" />
                      {group.criteria.length} {group.criteria.length === 1 ? "critério" : "critérios"}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </main>
      )}

      <Dialog open={Boolean(importing)} onOpenChange={(open) => !open && !busy && setImporting(null)}>
        <DialogContent className="glass-strong border-white/10 text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white">Importar do Excel</DialogTitle>
            <DialogDescription className="text-[#8fb4cc]">
              Encontrei estas turmas. Cada folha do Excel passa a ser uma turma tua.
            </DialogDescription>
          </DialogHeader>
          <ul className="max-h-72 space-y-2 overflow-y-auto">
            {(importing || []).map((item, i) => (
              <li key={i} className="rounded-2xl glass-inset px-3 py-2 text-sm">
                <p className="font-semibold text-white">{item.group.name}</p>
                <p className="text-xs text-[#8fb4cc]">
                  {item.group.students.length} alunos · {item.group.criteria.length} critérios
                  {item.group.criteria_title ? ` · ${item.group.criteria_title}` : ""}
                  {item.assessment ? " · com respostas E/NE" : ""}
                </p>
              </li>
            ))}
          </ul>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => setImporting(null)}
              className="text-sky-100/80 hover:bg-white/10 hover:text-white"
            >
              Cancelar
            </Button>
            <Button onClick={confirmImport} disabled={busy} className="glass-chip-on font-semibold">
              {busy ? "A importar…" : "Importar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ClassGroupForm open={formOpen} onOpenChange={setFormOpen} levels={levels} group={null} onSaved={load} />
    </div>
  );
}

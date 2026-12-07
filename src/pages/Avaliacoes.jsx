import React, { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ClipboardCheck, Lock, Plus, Users } from "lucide-react";
import AppNav from "@/components/swim/AppNav";
import PageBackdrop from "@/components/swim/PageBackdrop";
import ClassGroupForm from "@/components/swim/avaliacoes/ClassGroupForm";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { entities } from "@/lib/entities";
import { listClassGroups } from "@/server/avaliacoes";

export default function Avaliacoes() {
  const [groups, setGroups] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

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
          <Button
            onClick={() => setFormOpen(true)}
            className="w-full sm:w-auto glass-chip-on hover:bg-[#9fd8ff]/90 font-semibold"
          >
            <Plus className="w-4 h-4 mr-1" />
            Nova turma
          </Button>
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

      <ClassGroupForm open={formOpen} onOpenChange={setFormOpen} levels={levels} group={null} onSaved={load} />
    </div>
  );
}

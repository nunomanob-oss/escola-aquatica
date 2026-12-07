import React, { useEffect, useState } from "react";
import { Copy, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { clearMyDriveConfig, saveDriveConfig } from "@/server/avaliacoes";
import { resetDriveConfig } from "./googleDrive";
import { userMessage } from "./assessmentMeta";

const fieldStyles = "bg-white/5 border-white/10 text-white placeholder:text-[#8fb4cc]";
const CONSOLE = "https://console.cloud.google.com";

// Assistente para ligar o "Guardar no Drive". Basta um ID do cliente OAuth. Cada professor pode
// criar e colar o seu (só ele o usa); o admin pode também pôr o da app, que vale para todos os que
// não têm um próprio. Os passos na Google Cloud Console não podem ser feitos pela app; aqui ficam
// explicados com links diretos, e no fim cola-se o ID do cliente.
export default function DriveSetupDialog({ open, onOpenChange, current, isAdmin = false, onSaved }) {
  const [scope, setScope] = useState("mine");
  const [clientId, setClientId] = useState("");
  const [saving, setSaving] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const source = current?.source || "none";

  useEffect(() => {
    if (!open) return;
    setScope(isAdmin && source !== "mine" ? "app" : "mine");
  }, [open, isAdmin, source]);

  // Só mostra o ID que se está a editar (o meu ou o da app).
  useEffect(() => {
    if (!open) return;
    const same = source === scope;
    setClientId(same ? current?.clientId || "" : "");
  }, [open, scope, source, current]);

  const copy = (text) => {
    navigator.clipboard?.writeText(text);
    toast({ title: "Copiado." });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveDriveConfig({ data: { scope, clientId } });
      resetDriveConfig();
      toast({
        title: scope === "mine" ? "O teu ID do cliente foi guardado." : "Google Drive ligado para todos.",
        description: "Carrega outra vez em \"Guardar no Drive\" para escolheres a conta Google.",
      });
      onOpenChange(false);
      onSaved?.();
    } catch (error) {
      toast({ title: userMessage(error, "Não foi possível guardar. Confirma o ID do cliente."), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    try {
      const config = await clearMyDriveConfig();
      resetDriveConfig();
      toast({
        title: "Deixaste de usar o teu ID do cliente.",
        description: config.enabled ? "Passas a usar o da app." : "O Drive fica desligado até pores um ID do cliente outra vez.",
      });
      onOpenChange(false);
      onSaved?.();
    } catch (error) {
      toast({ title: userMessage(error, "Não foi possível apagar o ID."), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const Step = ({ n, title, children, link }) => (
    <li className="rounded-2xl glass-inset p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-white">
          <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-200/20 text-[11px] text-[#9fd8ff]">{n}</span>
          {title}
        </p>
        {link ? (
          <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-xs text-[#9fd8ff] hover:text-white">
            Abrir <ExternalLink className="h-3 w-3" />
          </a>
        ) : null}
      </div>
      <div className="mt-1 pl-7 text-xs leading-relaxed text-sky-100/75">{children}</div>
    </li>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto glass-strong border-white/10 text-white sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-white">Ligar o Google Drive</DialogTitle>
          <DialogDescription className="text-[#8fb4cc]">
            {scope === "mine"
              ? "Cria o teu próprio ID do cliente no teu projeto Google e cola-o no fim. Só tu o usas. "
              : "Este ID vale para todos os professores que não tenham um próprio. "}
            É gratuito e não precisa de cartão. A app cria a pasta "Escola Aquática - Avaliações" no teu Drive e
            só tem acesso a essa pasta e aos ficheiros que ela própria criar. Podes mudar-lhe o nome ou movê-la.
          </DialogDescription>
        </DialogHeader>

        {isAdmin ? (
          <div className="flex gap-1 rounded-full glass-inset p-1 text-xs" role="radiogroup" aria-label="Para quem é o ID">
            {[
              ["mine", "Só para mim"],
              ["app", "Para todos os professores"],
            ].map(([value, text]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={scope === value}
                onClick={() => setScope(value)}
                className={`flex-1 rounded-full px-3 py-1.5 ${scope === value ? "glass-chip-on font-semibold" : "text-sky-100/75 hover:text-white"}`}
              >
                {text}
              </button>
            ))}
          </div>
        ) : null}

        <p className="rounded-xl bg-sky-200/10 px-3 py-2 text-xs text-sky-100/80">
          {source === "mine"
            ? "Estás a usar o teu próprio ID do cliente."
            : source === "app"
              ? "Neste momento usas o ID do cliente da app. Só precisas de criar o teu se quiseres usar o teu próprio projeto Google."
              : "O Drive ainda não está ligado. Segue os 3 passos abaixo (cerca de 3 minutos)."}{" "}
          Para guardar noutro Drive não precisas de outro ID: usa "mudar de conta" por baixo do botão.
        </p>

        <ol className="space-y-2">
          <Step n={1} title="Ativar a Google Drive API" link={`${CONSOLE}/apis/library/drive.googleapis.com`}>
            Na Google Cloud Console, escolhe o projeto (ou cria um, ex.: "Escola Aquática") e carrega em
            "Ativar" na <b>Google Drive API</b>.
          </Step>
          <Step n={2} title="Ecrã de consentimento" link={`${CONSOLE}/auth/overview`}>
            Em "Google Auth Platform", se for a primeira vez, preenche o nome da app e o teu email. Em
            "Público-alvo" escolhe "Externo" e carrega em "Publicar app" (ou junta como utilizadores de
            teste os emails das contas Google que vão guardar ficheiros).
          </Step>
          <Step n={3} title="ID do cliente OAuth" link={`${CONSOLE}/auth/clients`}>
            Em "Clientes", cria um cliente do tipo <b>Aplicação Web</b> (ou abre o que já usas para entrar com
            Google). Em "Origens JavaScript autorizadas" junta este endereço:
            <span className="mt-1 flex items-center gap-2">
              <code className="rounded bg-black/30 px-2 py-0.5 text-[11px] text-white">{origin}</code>
              <button type="button" onClick={() => copy(origin)} className="text-[#9fd8ff] hover:text-white" aria-label="Copiar endereço">
                <Copy className="h-3.5 w-3.5" />
              </button>
            </span>
            Guarda e copia o <b>ID do cliente</b>.
          </Step>
        </ol>

        <div className="space-y-3 rounded-2xl glass-inset p-3">
          <div className="space-y-1">
            <Label className="text-[#d6ecf8]">ID do cliente</Label>
            <Input value={clientId} onChange={(e) => setClientId(e.target.value)} placeholder="123…-abc.apps.googleusercontent.com" className={fieldStyles} />
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          {source === "mine" && scope === "mine" ? (
            <Button variant="ghost" onClick={handleClear} disabled={saving} className="mr-auto text-red-200/90 hover:bg-white/10 hover:text-white">
              Deixar de usar o meu ID
            </Button>
          ) : null}
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-sky-100/80 hover:bg-white/10 hover:text-white">
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving || !clientId} className="glass-chip-on font-semibold">
            {saving ? "A guardar…" : scope === "mine" ? "Guardar o meu ID" : "Guardar para todos"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

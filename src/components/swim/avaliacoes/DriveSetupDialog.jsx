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

// Assistente para ligar o "Guardar no Drive". Cada professor pode criar e colar as suas próprias
// chaves (só ele as usa); o admin pode também pôr as chaves da app, que valem para todos os que não
// têm chaves próprias. Os passos na Google Cloud Console não podem ser feitos pela app; aqui ficam
// explicados com links diretos, e no fim cola-se as três chaves.
export default function DriveSetupDialog({ open, onOpenChange, current, isAdmin = false, onSaved }) {
  const [scope, setScope] = useState("mine");
  const [clientId, setClientId] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [appId, setAppId] = useState("");
  const [saving, setSaving] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const source = current?.source || "none";

  useEffect(() => {
    if (!open) return;
    setScope(isAdmin && source !== "mine" ? "app" : "mine");
  }, [open, isAdmin, source]);

  // Só mostra as chaves que se estão a editar (as minhas ou as da app).
  useEffect(() => {
    if (!open) return;
    const same = source === scope;
    setClientId(same ? current?.clientId || "" : "");
    setApiKey(same ? current?.apiKey || "" : "");
    setAppId(same ? current?.appId || "" : "");
  }, [open, scope, source, current]);

  const copy = (text) => {
    navigator.clipboard?.writeText(text);
    toast({ title: "Copiado." });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveDriveConfig({ data: { scope, clientId, apiKey, appId } });
      resetDriveConfig();
      toast({
        title: scope === "mine" ? "As tuas chaves foram guardadas." : "Google Drive ligado para todos.",
        description: "Carrega outra vez em \"Guardar no Drive\" para escolheres a conta e a pasta.",
      });
      onOpenChange(false);
      onSaved?.();
    } catch (error) {
      toast({ title: userMessage(error, "Não foi possível guardar. Confirma as três chaves."), variant: "destructive" });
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
        title: "Deixaste de usar as tuas chaves.",
        description: config.enabled ? "Passas a usar as chaves da app." : "O Drive fica desligado até pores chaves outra vez.",
      });
      onOpenChange(false);
      onSaved?.();
    } catch (error) {
      toast({ title: userMessage(error, "Não foi possível apagar as chaves."), variant: "destructive" });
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
              ? "Cria as tuas próprias chaves no teu projeto Google e cola-as no fim. Só tu as usas. "
              : "Estas chaves valem para todos os professores que não tenham chaves próprias. "}
            É gratuito e não precisa de cartão. A app só tem acesso à pasta que escolheres e aos ficheiros
            que ela própria criar.
          </DialogDescription>
        </DialogHeader>

        {isAdmin ? (
          <div className="flex gap-1 rounded-full glass-inset p-1 text-xs" role="radiogroup" aria-label="Para quem são as chaves">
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
            ? "Estás a usar as tuas próprias chaves."
            : source === "app"
              ? "Neste momento usas as chaves da app. Só precisas de criar as tuas se quiseres usar o teu próprio projeto Google."
              : "O Drive ainda não está ligado. Segue os passos abaixo (cerca de 5 minutos)."}{" "}
          Para guardar noutro Drive não precisas de chaves novas: usa "mudar de conta" por baixo do botão.
        </p>

        <ol className="space-y-2">
          <Step n={1} title="Ativar a Drive API e a Picker API" link={`${CONSOLE}/apis/library/drive.googleapis.com`}>
            Na Google Cloud Console, escolhe o projeto (ou cria um, ex.: "Escola Aquática") e carrega em
            "Ativar" na <b>Google Drive API</b>. Faz o mesmo na{" "}
            <a className="underline" href={`${CONSOLE}/apis/library/picker.googleapis.com`} target="_blank" rel="noopener noreferrer">
              Google Picker API
            </a>
            .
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
          <Step n={4} title="Chave de API" link={`${CONSOLE}/apis/credentials`}>
            Em "Credenciais", carrega em "Criar credenciais" e depois em "Chave de API". Copia a chave. Para
            mais segurança, restringe-a à Google Picker API e ao endereço da app.
          </Step>
          <Step n={5} title="Número do projeto" link={`${CONSOLE}/home/dashboard`}>
            No painel inicial do projeto, no cartão "Informações do projeto", copia o <b>Número do projeto</b>{" "}
            (só algarismos).
          </Step>
        </ol>

        <div className="space-y-3 rounded-2xl glass-inset p-3">
          <div className="space-y-1">
            <Label className="text-[#d6ecf8]">ID do cliente</Label>
            <Input value={clientId} onChange={(e) => setClientId(e.target.value)} placeholder="123…-abc.apps.googleusercontent.com" className={fieldStyles} />
          </div>
          <div className="space-y-1">
            <Label className="text-[#d6ecf8]">Chave de API</Label>
            <Input value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="AIza…" className={fieldStyles} />
          </div>
          <div className="space-y-1">
            <Label className="text-[#d6ecf8]">Número do projeto</Label>
            <Input value={appId} onChange={(e) => setAppId(e.target.value)} placeholder="123456789012" inputMode="numeric" className={fieldStyles} />
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          {source === "mine" && scope === "mine" ? (
            <Button variant="ghost" onClick={handleClear} disabled={saving} className="mr-auto text-red-200/90 hover:bg-white/10 hover:text-white">
              Deixar de usar as minhas chaves
            </Button>
          ) : null}
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-sky-100/80 hover:bg-white/10 hover:text-white">
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving || !clientId || !apiKey || !appId} className="glass-chip-on font-semibold">
            {saving ? "A guardar…" : scope === "mine" ? "Guardar as minhas chaves" : "Guardar para todos"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import React, { useEffect, useState } from "react";
import { Copy, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { saveDriveConfig } from "@/server/avaliacoes";
import { resetDriveConfig } from "./googleDrive";
import { userMessage } from "./assessmentMeta";

const fieldStyles = "bg-white/5 border-white/10 text-white placeholder:text-[#8fb4cc]";
const CONSOLE = "https://console.cloud.google.com";

// Assistente para o admin ligar o "Guardar no Drive" (uma vez, vale para todos os professores).
// Os passos na Google Cloud Console não podem ser feitos pela app; aqui ficam explicados com links
// diretos, e no fim o admin cola as três chaves.
export default function DriveSetupDialog({ open, onOpenChange, current, onSaved }) {
  const [clientId, setClientId] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [appId, setAppId] = useState("");
  const [saving, setSaving] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  useEffect(() => {
    if (!open) return;
    setClientId(current?.clientId || "");
    setApiKey(current?.apiKey || "");
    setAppId(current?.appId || "");
  }, [open, current]);

  const copy = (text) => {
    navigator.clipboard?.writeText(text);
    toast({ title: "Copiado." });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveDriveConfig({ data: { clientId, apiKey, appId } });
      resetDriveConfig();
      toast({ title: "Google Drive ligado.", description: "Carrega outra vez em \"Guardar no Drive\" para escolheres a pasta." });
      onOpenChange(false);
      onSaved?.();
    } catch (error) {
      toast({ title: userMessage(error, "Não foi possível guardar. Confirma as três chaves."), variant: "destructive" });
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
            Faz-se uma vez e vale para todos os professores. É gratuito e não precisa de cartão. A app só
            terá acesso à pasta que cada professor escolher e aos ficheiros que ela própria criar.
          </DialogDescription>
        </DialogHeader>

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
            "Público-alvo" escolhe "Externo" e carrega em "Publicar app" (ou junta os emails dos professores
            como utilizadores de teste).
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

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-sky-100/80 hover:bg-white/10 hover:text-white">
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving || !clientId || !apiKey || !appId} className="glass-chip-on font-semibold">
            {saving ? "A guardar…" : "Guardar e ligar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

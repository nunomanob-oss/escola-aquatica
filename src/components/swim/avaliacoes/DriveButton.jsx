import React, { useEffect, useState } from "react";
import { toast as sonnerToast } from "sonner";
import { CloudUpload } from "lucide-react";
import { Button } from "@/components/ui/button";
import DriveSetupDialog from "./DriveSetupDialog";
import { DriveNotConfigured, driveStatus, prepareDrive, rememberedFolder, saveToDrive } from "./googleDrive";

// Botão "Guardar no Drive" com a pasta lembrada por baixo e a opção de a mudar.
// Se o Drive ainda não estiver ligado, abre o assistente (qualquer professor pode pôr as suas chaves).
// Por baixo: mudar a pasta, mudar de conta Google e configurar as chaves.
// build: async () => { blob, name, title }
export default function DriveButton({ build, label = "Guardar no Drive", className = "" }) {
  const [busy, setBusy] = useState(false);
  const [folder, setFolder] = useState(null);
  const [status, setStatus] = useState({ enabled: false, isAdmin: false, source: "none", config: null });
  const [setupOpen, setSetupOpen] = useState(false);

  const refresh = () => driveStatus().then(setStatus);

  useEffect(() => {
    setFolder(rememberedFolder());
    prepareDrive();
    refresh();
  }, []);

  const run = async ({ changeFolder = false, switchAccount = false } = {}) => {
    if (busy) return;
    if (!status.enabled) {
      setSetupOpen(true);
      return;
    }
    setBusy(true);
    try {
      const result = await saveToDrive(build, { changeFolder, switchAccount });
      if (!result) return; // cancelou a escolha da pasta
      setFolder(result.folder);
      sonnerToast.success(`Guardado no Drive, na pasta "${result.folder.name}".`, {
        action: { label: "Abrir no Sheets", onClick: () => window.open(result.link, "_blank", "noopener") },
        duration: 10000,
      });
    } catch (error) {
      if (error?.message === "CANCELADO") return;
      if (error instanceof DriveNotConfigured) {
        setSetupOpen(true);
        return;
      }
      sonnerToast.error(error?.message || "Não foi possível guardar no Drive.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`flex flex-col items-start gap-0.5 ${className}`}>
      <Button onClick={() => run()} disabled={busy} className="glass-chip rounded-md">
        <CloudUpload className="w-4 h-4 mr-1" />
        {busy ? "A guardar…" : label}
      </Button>
      <div className="flex flex-wrap gap-x-2 px-1 text-[11px] text-sky-100/60">
        {folder && status.enabled ? (
          <button type="button" onClick={() => run({ changeFolder: true })} disabled={busy} className="max-w-48 truncate hover:text-white" title="Mudar a pasta do Drive">
            Pasta: {folder.name} · mudar
          </button>
        ) : null}
        {status.enabled ? (
          <button type="button" onClick={() => run({ switchAccount: true })} disabled={busy} className="hover:text-white" title="Entrar com outra conta Google e escolher a pasta">
            mudar de conta
          </button>
        ) : null}
        <button type="button" onClick={() => setSetupOpen(true)} className="hover:text-white">
          {status.source === "mine" ? "as minhas chaves" : status.enabled ? "chaves" : "Ligar o Drive"}
        </button>
      </div>
      <DriveSetupDialog
        open={setupOpen}
        onOpenChange={setSetupOpen}
        current={status.config}
        isAdmin={status.isAdmin}
        onSaved={() => {
          refresh();
          prepareDrive();
        }}
      />
    </div>
  );
}

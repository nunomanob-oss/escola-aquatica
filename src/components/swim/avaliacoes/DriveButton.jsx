import React, { useEffect, useState } from "react";
import { toast as sonnerToast } from "sonner";
import { CloudUpload } from "lucide-react";
import { Button } from "@/components/ui/button";
import DriveSetupDialog from "./DriveSetupDialog";
import { DriveNotConfigured, driveStatus, prepareDrive, rememberedFolder, saveToDrive } from "./googleDrive";

// Botão "Guardar no Drive" com a pasta lembrada por baixo e a opção de a mudar.
// Se o Drive ainda não estiver ligado: o admin vê o assistente; um professor é avisado.
// build: async () => { blob, name, title }
export default function DriveButton({ build, label = "Guardar no Drive", className = "" }) {
  const [busy, setBusy] = useState(false);
  const [folder, setFolder] = useState(null);
  const [status, setStatus] = useState({ enabled: false, isAdmin: false, config: null });
  const [setupOpen, setSetupOpen] = useState(false);

  const refresh = () => driveStatus().then(setStatus);

  useEffect(() => {
    setFolder(rememberedFolder());
    prepareDrive();
    refresh();
  }, []);

  const run = async (changeFolder) => {
    if (busy) return;
    if (!status.enabled && status.isAdmin) {
      setSetupOpen(true);
      return;
    }
    setBusy(true);
    try {
      const result = await saveToDrive(build, { changeFolder });
      if (!result) return; // cancelou a escolha da pasta
      setFolder(result.folder);
      sonnerToast.success(`Guardado no Drive, na pasta "${result.folder.name}".`, {
        action: { label: "Abrir no Sheets", onClick: () => window.open(result.link, "_blank", "noopener") },
        duration: 10000,
      });
    } catch (error) {
      if (error?.message === "CANCELADO") return;
      if (error instanceof DriveNotConfigured) {
        if (error.isAdmin) setSetupOpen(true);
        else
          sonnerToast.error("O Google Drive ainda não está ligado a esta app.", {
            description: "Pede ao administrador para o ligar (é feito uma vez para todos).",
          });
        return;
      }
      sonnerToast.error(error?.message || "Não foi possível guardar no Drive.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`flex flex-col items-start gap-0.5 ${className}`}>
      <Button onClick={() => run(false)} disabled={busy} className="glass-chip rounded-md">
        <CloudUpload className="w-4 h-4 mr-1" />
        {busy ? "A guardar…" : label}
      </Button>
      <div className="flex gap-2 px-1 text-[11px] text-sky-100/60">
        {folder && status.enabled ? (
          <button type="button" onClick={() => run(true)} disabled={busy} className="max-w-48 truncate hover:text-white" title="Mudar a pasta do Drive">
            Pasta: {folder.name} · mudar
          </button>
        ) : null}
        {status.isAdmin ? (
          <button type="button" onClick={() => setSetupOpen(true)} className="hover:text-white">
            {status.enabled ? "configurar" : "Ligar o Drive (admin)"}
          </button>
        ) : null}
      </div>
      <DriveSetupDialog
        open={setupOpen}
        onOpenChange={setSetupOpen}
        current={status.config}
        onSaved={() => {
          refresh();
          prepareDrive();
        }}
      />
    </div>
  );
}

import React, { useEffect, useState } from "react";
import { toast as sonnerToast } from "sonner";
import { CloudUpload } from "lucide-react";
import { Button } from "@/components/ui/button";
import DriveSetupDialog from "./DriveSetupDialog";
import { DriveNotConfigured, driveStatus, folderLink, prepareDrive, rememberedFolder, saveToDrive } from "./googleDrive";

// Botão "Guardar no Drive" com a pasta lembrada por baixo e a opção de a mudar.
// Se o Drive ainda não estiver ligado, abre o assistente (qualquer professor pode pôr as suas chaves).
// Por baixo: abrir a pasta no Drive, mudar de conta Google e configurar o ID do cliente.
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

  const run = async ({ switchAccount = false } = {}) => {
    if (busy) return;
    if (!status.enabled) {
      setSetupOpen(true);
      return;
    }
    setBusy(true);
    try {
      const result = await saveToDrive(build, { switchAccount });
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
          <a href={folderLink(folder)} target="_blank" rel="noopener noreferrer" className="max-w-48 truncate hover:text-white" title="Abrir a pasta no Drive">
            Pasta: {folder.name}
          </a>
        ) : null}
        {status.enabled ? (
          <button type="button" onClick={() => run({ switchAccount: true })} disabled={busy} className="hover:text-white" title="Guardar no Drive de outra conta Google">
            mudar de conta
          </button>
        ) : null}
        <button type="button" onClick={() => setSetupOpen(true)} className="hover:text-white">
          {status.enabled ? "configurar" : "Ligar o Drive"}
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

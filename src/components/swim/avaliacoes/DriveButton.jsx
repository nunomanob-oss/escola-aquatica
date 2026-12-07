import React, { useEffect, useState } from "react";
import { toast as sonnerToast } from "sonner";
import { CloudUpload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DriveNotConfigured, prepareDrive, rememberedFolder, saveToDrive } from "./googleDrive";

// Botão "Guardar no Drive" com a pasta lembrada por baixo e a opção de a mudar.
// build: async () => { blob, name, title }
export default function DriveButton({ build, label = "Guardar no Drive", className = "" }) {
  const [busy, setBusy] = useState(false);
  const [folder, setFolder] = useState(null);

  useEffect(() => {
    setFolder(rememberedFolder());
    prepareDrive();
  }, []);

  const run = async (changeFolder) => {
    if (busy) return;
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
        sonnerToast.error("O Google Drive ainda não está ligado a esta app.", {
          description: "Faltam as chaves da Google no servidor (GOOGLE_PICKER_API_KEY e GOOGLE_PROJECT_NUMBER).",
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
      {folder ? (
        <button
          type="button"
          onClick={() => run(true)}
          disabled={busy}
          className="max-w-56 truncate px-1 text-[11px] text-sky-100/60 hover:text-white"
          title="Mudar a pasta do Drive"
        >
          Pasta: {folder.name} · mudar
        </button>
      ) : null}
    </div>
  );
}

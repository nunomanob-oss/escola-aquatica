import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AUTH_REQUIRED_EVENT,
  FAILED_EVENT,
  SYNC_EVENT,
  discardFailed,
  failedWrites,
  flushQueue,
  pendingCount,
  retryFailed,
} from "./offlineQueue";

const BOX = "fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md glass-strong rounded-2xl p-4 text-sm text-[#d6ecf8] shadow-xl";
const BTN = "min-h-11 rounded-xl px-4 font-medium";

// Aviso quando há alterações por enviar com a sessão terminada, ou recusadas pelo servidor.
export default function SyncNotice() {
  const [authNeeded, setAuthNeeded] = useState(false);
  const [failed, setFailed] = useState(() => failedWrites().length);

  useEffect(() => {
    const onAuth = () => setAuthNeeded(pendingCount() > 0);
    const onFailed = () => setFailed(failedWrites().length);
    const onSync = () => setAuthNeeded(false);
    window.addEventListener(AUTH_REQUIRED_EVENT, onAuth);
    window.addEventListener(FAILED_EVENT, onFailed);
    window.addEventListener(SYNC_EVENT, onSync);
    return () => {
      window.removeEventListener(AUTH_REQUIRED_EVENT, onAuth);
      window.removeEventListener(FAILED_EVENT, onFailed);
      window.removeEventListener(SYNC_EVENT, onSync);
    };
  }, []);

  if (authNeeded) {
    return (
      <div role="alert" className={BOX}>
        <p>A sessão terminou. Tens {pendingCount()} alteração(ões) guardadas neste telemóvel. Entra outra vez para as enviar.</p>
        <Link to="/login" className={`${BTN} mt-3 inline-flex items-center bg-[#9fd8ff] text-[#06243a]`}>Entrar</Link>
      </div>
    );
  }
  if (!failed) return null;
  return (
    <div role="alert" className={BOX}>
      <p>{failed} alteração(ões) foram recusadas pelo servidor: {failedWrites()[0]?.error}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" className={`${BTN} bg-[#9fd8ff] text-[#06243a]`} onClick={() => { retryFailed(); flushQueue().catch(() => {}); }}>Tentar outra vez</button>
        <button type="button" className={`${BTN} border border-[#1a4560] text-[#8fb4cc]`} onClick={() => { if (window.confirm("Descartar estas alterações?")) discardFailed(); }}>Descartar</button>
      </div>
    </div>
  );
}

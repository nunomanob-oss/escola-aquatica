import { useEffect } from "react";
import { flushQueue, setQueueOwner } from "./offlineQueue";
import SyncNotice from "./SyncNotice";

// Envia a fila de escrita ao arrancar e sempre que a rede volta; mostra avisos de sincronização.
// Só envia as operações do utilizador com sessão (userId).
export default function OfflineSync({ userId }) {
  useEffect(() => {
    setQueueOwner(userId);
    const flush = () => {
      flushQueue(userId).catch(() => {});
    };
    flush();
    window.addEventListener("online", flush);
    const timer = setInterval(flush, 60000);
    return () => {
      window.removeEventListener("online", flush);
      clearInterval(timer);
    };
  }, [userId]);

  return <SyncNotice />;
}

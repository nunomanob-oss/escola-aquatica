import { useEffect } from "react";

// Regista o service worker (public/sw.js) para a app abrir sem rede. Só em produção:
// em desenvolvimento o Vite serve ficheiros que mudam a cada gravação.
export default function ServiceWorker() {
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Sem service worker a app continua a funcionar com rede.
    });
  }, []);
  return null;
}

// Terminar sessão e apagar o que a app guardou neste dispositivo (cache offline, seleções,
// operações por enviar). Assim, num telemóvel partilhado, o colega seguinte não vê os dados.
import { signOut } from "@/lib/auth-client";
import { pendingCount } from "./offlineQueue";

const LOCAL_PREFIXES = ["swim_", "niveis_"];

export function clearLocalData() {
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && LOCAL_PREFIXES.some((p) => key.startsWith(p))) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Armazenamento bloqueado: não há nada para limpar.
  }
  // Páginas guardadas pelo service worker (public/sw.js).
  navigator.serviceWorker?.controller?.postMessage("clear-pages");
}

// Devolve false se o utilizador desistir (tem alterações ainda por enviar).
export async function logoutAndClear() {
  const pending = pendingCount();
  if (
    pending > 0 &&
    !window.confirm(
      `Tens ${pending} alteração(ões) ainda por enviar (sem rede). Se saíres agora, perdem-se. Sair mesmo assim?`
    )
  ) {
    return false;
  }
  await signOut().catch(() => undefined);
  clearLocalData();
  return true;
}

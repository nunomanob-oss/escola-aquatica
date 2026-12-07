import { getDriveConfig } from "@/server/avaliacoes";
import { XLSX_MIME } from "./exportXlsx";

// "Guardar no Drive": o professor entra com a conta Google e a app guarda um Google Sheet
// (convertido do Excel, mantém cores, larguras e células unidas) na pasta FOLDER_NAME, que ela
// própria cria no Drive dessa conta. A pasta pode ser renomeada ou movida no Drive.
// Usa só o scope drive.file: a app vê apenas a pasta e os ficheiros que ela própria criou.
// Basta o ID do cliente OAuth (sem chave de API nem Google Picker).
// Tudo corre no browser; o servidor da app não recebe nem guarda tokens da Google.

const SCOPE = "https://www.googleapis.com/auth/drive.file";
const FOLDER_KEY = "avaliacoes.drivePasta";
export const FOLDER_NAME = "Escola Aquática - Avaliações";
const FOLDER_MIME = "application/vnd.google-apps.folder";
const API = "https://www.googleapis.com/drive/v3/files";

let configPromise = null;
let token = null; // { value, expiresAt }

export class DriveNotConfigured extends Error {
  constructor(isAdmin) {
    super("O Google Drive ainda não está configurado.");
    this.isAdmin = isAdmin;
  }
}

// Estado da configuração (para mostrar o assistente e de onde vêm as chaves).
export async function driveStatus() {
  try {
    const config = await loadConfig();
    return { enabled: config.enabled, isAdmin: config.isAdmin, source: config.source, config };
  } catch {
    return { enabled: false, isAdmin: false, source: "none", config: null };
  }
}

// Depois de mudar as chaves, volta a ler a configuração e esquece a sessão e a pasta da Google.
export function resetDriveConfig() {
  configPromise = null;
  forgetAccount();
}

// "Mudar de conta Google": esquece a sessão atual e a pasta; o próximo envio pede a conta.
export function forgetAccount() {
  if (token && window.google?.accounts?.oauth2?.revoke) {
    try {
      window.google.accounts.oauth2.revoke(token.value, () => {});
    } catch {
      /* ignora */
    }
  }
  token = null;
  forgetFolder();
}

export function rememberedFolder() {
  try {
    return JSON.parse(localStorage.getItem(FOLDER_KEY) || "null");
  } catch {
    return null;
  }
}

export function forgetFolder() {
  localStorage.removeItem(FOLDER_KEY);
}

export function folderLink(folder) {
  return `https://drive.google.com/drive/folders/${folder.id}`;
}

// Guarda o ficheiro na pasta da app (encontra-a ou cria-a na primeira vez).
// build: async () => { blob, name, title }. Só é chamado depois do login, para a janela da Google
// abrir logo a seguir ao clique. Devolve { link, folder }.
// switchAccount: mostra a lista de contas Google para guardar noutro Drive.
export async function saveToDrive(build, { switchAccount = false } = {}) {
  const config = await loadConfig();
  if (!config.enabled) throw new DriveNotConfigured(config.isAdmin);
  await loadScript("https://accounts.google.com/gsi/client");
  if (switchAccount) forgetAccount();
  const accessToken = await getToken(config.clientId, { selectAccount: switchAccount });

  let folder = rememberedFolder() || (await findOrCreateFolder(accessToken));
  localStorage.setItem(FOLDER_KEY, JSON.stringify(folder));

  const file = await build();
  try {
    return { link: await upload(file, folder.id, accessToken), folder };
  } catch (error) {
    // A pasta foi apagada (ou é de outra conta): procura ou cria outra vez, uma vez.
    if (error.status !== 404) throw error;
    forgetFolder();
    folder = await findOrCreateFolder(accessToken);
    localStorage.setItem(FOLDER_KEY, JSON.stringify(folder));
    return { link: await upload(file, folder.id, accessToken), folder };
  }
}

async function driveFetch(url, accessToken, init = {}) {
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${accessToken}`, ...(init.headers || {}) },
  });
  if (!response.ok) {
    if (response.status === 401) token = null;
    const error = new Error("A Google recusou o pedido ao Drive.");
    error.status = response.status;
    throw error;
  }
  return response.json();
}

// Com drive.file a pesquisa só vê o que a app criou: se já houver a pasta (mesmo renomeada ou
// movida, pela propriedade escolaAquatica), usa-a; senão cria-a na raiz do Drive.
async function findOrCreateFolder(accessToken) {
  const q = `mimeType='${FOLDER_MIME}' and trashed=false and appProperties has { key='escolaAquatica' and value='avaliacoes' }`;
  const found = await driveFetch(`${API}?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=1&orderBy=createdTime`, accessToken);
  if (found.files?.length) return { id: found.files[0].id, name: found.files[0].name };
  const created = await driveFetch(`${API}?fields=id,name`, accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: FOLDER_MIME, appProperties: { escolaAquatica: "avaliacoes" } }),
  });
  return { id: created.id, name: created.name };
}

// Carrega a configuração e os scripts da Google ao abrir a página, para que o clique no botão
// abra logo a janela da Google (os browsers bloqueiam janelas que demoram a abrir depois do clique).
export async function prepareDrive() {
  try {
    const config = await loadConfig();
    if (config.enabled) await loadScript("https://accounts.google.com/gsi/client");
    return config.enabled;
  } catch {
    return false;
  }
}

function loadConfig() {
  configPromise ??= getDriveConfig().catch((error) => {
    configPromise = null;
    throw error;
  });
  return configPromise;
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)?.dataset.loaded) return resolve();
    const script = document.querySelector(`script[src="${src}"]`) || document.createElement("script");
    script.addEventListener("load", () => {
      script.dataset.loaded = "1";
      resolve();
    });
    script.addEventListener("error", () => reject(new Error("Não foi possível carregar o Google.")));
    if (!script.src) {
      script.src = src;
      script.async = true;
      document.head.appendChild(script);
    }
  });
}

// Janela de login da Google. Na primeira vez pede autorização; depois é quase sempre imediato.
function getToken(clientId, { selectAccount = false } = {}) {
  if (token && token.expiresAt > Date.now() + 60_000) return Promise.resolve(token.value);
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error("Não foi possível entrar na conta Google."));
          return;
        }
        token = { value: response.access_token, expiresAt: Date.now() + Number(response.expires_in || 3600) * 1000 };
        resolve(token.value);
      },
      error_callback: (error) =>
        reject(new Error(error?.type === "popup_closed" ? "CANCELADO" : "Não foi possível entrar na conta Google.")),
    });
    client.requestAccessToken(selectAccount ? { prompt: "select_account" } : token ? { prompt: "" } : {});
  });
}

// Envia o Excel e pede à Google para o converter num Google Sheet dentro da pasta.
async function upload(file, folderId, accessToken) {
  const metadata = {
    name: file.title || file.name.replace(/\.xlsx$/, ""),
    mimeType: "application/vnd.google-apps.spreadsheet",
    parents: [folderId],
  };
  const body = new FormData();
  body.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  body.append("file", new Blob([file.blob], { type: XLSX_MIME }));
  const response = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink",
    { method: "POST", headers: { Authorization: `Bearer ${accessToken}` }, body },
  );
  if (!response.ok) {
    if (response.status === 401) token = null;
    const error = new Error("A Google recusou guardar o ficheiro nessa pasta.");
    error.status = response.status;
    throw error;
  }
  const json = await response.json();
  return json.webViewLink || `https://docs.google.com/spreadsheets/d/${json.id}/edit`;
}

import { getDriveConfig } from "@/server/avaliacoes";
import { XLSX_MIME } from "./exportXlsx";

// "Guardar no Drive": o professor entra com a conta Google, escolhe uma pasta (Google Picker)
// e a app cria lá um Google Sheet convertido do Excel (mantém cores, larguras e células unidas).
// Usa só o scope drive.file: a app vê apenas a pasta escolhida e os ficheiros que ela própria cria.
// Tudo corre no browser; o servidor da app não recebe nem guarda tokens da Google.

const SCOPE = "https://www.googleapis.com/auth/drive.file";
const FOLDER_KEY = "avaliacoes.drivePasta";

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

// Guarda o ficheiro na pasta lembrada ou, se não houver (ou changeFolder), pede para escolher.
// build: async () => { blob, name, title }. Só é chamado depois do login e da pasta, para a janela
// da Google abrir logo a seguir ao clique. Devolve { link, folder } ou null se o professor cancelar.
// switchAccount: mostra a lista de contas Google para escolher outra (e outra pasta).
export async function saveToDrive(build, { changeFolder = false, switchAccount = false } = {}) {
  const config = await loadConfig();
  if (!config.enabled) throw new DriveNotConfigured(config.isAdmin);
  await Promise.all([loadScript("https://accounts.google.com/gsi/client"), loadPicker()]);
  if (switchAccount) {
    forgetAccount();
    changeFolder = true;
  }
  const accessToken = await getToken(config.clientId, { selectAccount: switchAccount });

  let folder = changeFolder ? null : rememberedFolder();
  if (!folder) {
    folder = await pickFolder(config, accessToken);
    if (!folder) return null;
    localStorage.setItem(FOLDER_KEY, JSON.stringify(folder));
  }

  const file = await build();
  try {
    const link = await upload(file, folder.id, accessToken);
    return { link, folder };
  } catch (error) {
    // A pasta lembrada pode ter sido apagada ou o acesso retirado: volta a pedir a pasta uma vez.
    if (!changeFolder && error.status === 404) {
      forgetFolder();
      return saveToDrive(async () => file, { changeFolder: true });
    }
    throw error;
  }
}

// Carrega a configuração e os scripts da Google ao abrir a página, para que o clique no botão
// abra logo a janela da Google (os browsers bloqueiam janelas que demoram a abrir depois do clique).
export async function prepareDrive() {
  try {
    const config = await loadConfig();
    if (config.enabled) await Promise.all([loadScript("https://accounts.google.com/gsi/client"), loadPicker()]);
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

async function loadPicker() {
  await loadScript("https://apis.google.com/js/api.js");
  if (window.google?.picker) return;
  await new Promise((resolve) => window.gapi.load("picker", resolve));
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

function pickFolder(config, accessToken) {
  const { picker } = window.google;
  return new Promise((resolve) => {
    const view = new picker.DocsView(picker.ViewId.FOLDERS)
      .setIncludeFolders(true)
      .setSelectFolderEnabled(true)
      .setMimeTypes("application/vnd.google-apps.folder");
    const shared = new picker.DocsView(picker.ViewId.FOLDERS)
      .setIncludeFolders(true)
      .setSelectFolderEnabled(true)
      .setEnableDrives(true)
      .setMimeTypes("application/vnd.google-apps.folder");
    new picker.PickerBuilder()
      .setTitle("Escolhe a pasta onde guardar as avaliações")
      .setLocale("pt-PT")
      .addView(view)
      .addView(shared)
      .enableFeature(picker.Feature.SUPPORT_DRIVES)
      .setOAuthToken(accessToken)
      .setDeveloperKey(config.apiKey)
      .setAppId(config.appId)
      .setCallback((data) => {
        if (data.action === picker.Action.PICKED) {
          const doc = data.docs[0];
          resolve({ id: doc.id, name: doc.name });
        } else if (data.action === picker.Action.CANCEL) {
          resolve(null);
        }
      })
      .build()
      .setVisible(true);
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
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,webViewLink",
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

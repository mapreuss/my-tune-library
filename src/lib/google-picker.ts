import { ensureGoogleAuthInteractive } from "./google-auth";
import { getGooglePickerConfig } from "./google-config.functions";

const GAPI_SRC = "https://apis.google.com/js/api.js";

type PickerWindow = Window & {
  gapi?: { load: (name: string, cb: () => void) => void };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  google?: any;
};

let pickerReady: Promise<void> | null = null;

function loadPicker(): Promise<void> {
  if (pickerReady) return pickerReady;
  pickerReady = new Promise((resolve, reject) => {
    const w = window as PickerWindow;
    const done = () => w.gapi!.load("picker", () => resolve());
    if (w.gapi) return done();
    const s = document.createElement("script");
    s.src = GAPI_SRC;
    s.async = true;
    s.onload = done;
    s.onerror = () => {
      pickerReady = null;
      reject(new Error("Falha ao carregar o seletor do Google."));
    };
    document.head.appendChild(s);
  });
  return pickerReady;
}

/** Faz login no Google e abre o seletor de planilhas. Retorna a URL escolhida ou null se cancelado. */
export async function pickSpreadsheet(): Promise<string | null> {
  const [token, cfg] = await Promise.all([
    ensureGoogleAuthInteractive(),
    getGooglePickerConfig(),
    loadPicker(),
  ]).then(([t, c]) => [t, c] as const);
  if (!cfg.apiKey) throw new Error("Chave do seletor do Google não configurada.");
  const g = (window as PickerWindow).google;
  return new Promise((resolve) => {
    const view = new g.picker.DocsView(g.picker.ViewId.SPREADSHEETS)
      .setIncludeFolders(true)
      .setMimeTypes("application/vnd.google-apps.spreadsheet");
    let builder = new g.picker.PickerBuilder()
      .addView(view)
      .setOAuthToken(token)
      .setDeveloperKey(cfg.apiKey)
      .setLocale("pt-BR")
      .setTitle("Escolha sua planilha")
      .setCallback((data: { action: string; docs?: { id: string; url?: string }[] }) => {
        if (data.action === g.picker.Action.PICKED && data.docs?.[0]) {
          const d = data.docs[0];
          resolve(d.url ?? `https://docs.google.com/spreadsheets/d/${d.id}/edit`);
        } else if (data.action === g.picker.Action.CANCEL) {
          resolve(null);
        }
      });
    if (cfg.appId) builder = builder.setAppId(cfg.appId);
    builder.build().setVisible(true);
  });
}

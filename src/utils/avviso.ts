// Avvisi e conferme multipiattaforma. Sul nativo e' `Alert.alert` di React
// Native (comportamento invariato); sul web, dove `Alert.alert` non mostra
// nulla, si apre una piccola finestra di dialogo (overlay DOM) con gli stessi
// titolo, messaggio e bottoni: i callback `onPress` funzionano come sul nativo
// (conferme si'/no comprese, anche con 3 bottoni).
import { Alert, Platform } from "react-native";

export type BottoneAvviso = {
  text?: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: () => void;
};

function avvisoWeb(titolo: string, messaggio: string | undefined, bottoni: BottoneAvviso[]) {
  if (typeof document === "undefined") return;
  const scuro = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const fg = scuro ? "#F1F5F9" : "#0F172A";
  const bg = scuro ? "#1E293B" : "#FFFFFF";
  const bordo = scuro ? "#334155" : "#CBD5E1";

  const overlay = document.createElement("div");
  overlay.setAttribute("role", "alertdialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("data-testid", "avviso");
  overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:2147483647;padding:16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif";

  const box = document.createElement("div");
  box.style.cssText = `background:${bg};color:${fg};border-radius:14px;max-width:420px;width:100%;padding:20px;box-shadow:0 10px 40px rgba(0,0,0,.35);max-height:90vh;overflow:auto`;
  const h = document.createElement("div");
  h.textContent = titolo;
  h.style.cssText = "font-size:17px;font-weight:700;margin-bottom:8px";
  box.appendChild(h);
  if (messaggio) {
    const p = document.createElement("div");
    p.textContent = messaggio;
    p.style.cssText = "font-size:14px;line-height:1.45;white-space:pre-wrap;margin-bottom:16px";
    box.appendChild(p);
  }
  const riga = document.createElement("div");
  riga.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end";

  const annulla = bottoni.find((b) => b.style === "cancel");
  let chiuso = false;
  const chiudi = (b?: BottoneAvviso) => {
    if (chiuso) return;
    chiuso = true;
    document.removeEventListener("keydown", onKey, true);
    overlay.remove();
    b?.onPress?.();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); chiudi(annulla); }
  };

  let primo: HTMLButtonElement | null = null;
  bottoni.forEach((b) => {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = b.text ?? "OK";
    el.setAttribute("data-testid", `avviso-${(b.text ?? "OK").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`);
    const evidenza = b.style !== "cancel";
    const colore = b.style === "destructive" ? "#DC2626" : "#2563EB";
    el.style.cssText = `cursor:pointer;font:inherit;font-size:14px;font-weight:600;padding:8px 14px;border-radius:8px;border:1px solid ${evidenza ? colore : bordo};background:${evidenza ? colore : "transparent"};color:${evidenza ? "#fff" : fg}`;
    el.onclick = () => chiudi(b);
    riga.appendChild(el);
    if (!primo && evidenza) primo = el;
  });
  box.appendChild(riga);
  overlay.appendChild(box);
  overlay.addEventListener("mousedown", (e) => { if (e.target === overlay && annulla) chiudi(annulla); });
  document.addEventListener("keydown", onKey, true);
  document.body.appendChild(overlay);
  ((primo ?? riga.querySelector("button")) as HTMLButtonElement | null)?.focus();
}

export function avviso(titolo: string, messaggio?: string, bottoni?: BottoneAvviso[]) {
  if (Platform.OS === "web") {
    avvisoWeb(titolo, messaggio, bottoni && bottoni.length ? bottoni : [{ text: "OK" }]);
    return;
  }
  Alert.alert(titolo, messaggio, bottoni);
}

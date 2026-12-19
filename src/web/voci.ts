import type { Href } from "expo-router";

export type VoceMenu = {
  chiave: string;
  etichetta: string;
  icona: string;
  /** Lettera della scorciatoia "G + lettera" */
  tasto?: string;
  href: Href;
  badge?: "pratiche" | "scadenze";
  /** Separatore prima della voce */
  separatore?: boolean;
};

const adesso = () => String(Date.now());

export const VOCI_MENU: VoceMenu[] = [
  { chiave: "dashboard", etichetta: "Dashboard", icona: "grid", tasto: "D", href: "/(app)/dashboard" },
  { chiave: "pratiche", etichetta: "Pratiche", icona: "folder", tasto: "P", badge: "pratiche", href: { pathname: "/(app)/archivio", params: { tab: "pratiche", _t: adesso() } } },
  { chiave: "clienti", etichetta: "Clienti", icona: "users", tasto: "C", href: "/(app)/clienti" },
  { chiave: "scadenze", etichetta: "Scadenze", icona: "clock", tasto: "S", badge: "scadenze", href: { pathname: "/(app)/calendario", params: { view: "Settimana", _t: adesso() } } },
  { chiave: "calendario", etichetta: "Calendario", icona: "calendar", tasto: "A", href: { pathname: "/(app)/calendario", params: { view: "Mese", _t: adesso() } } },
  { chiave: "calcolatori", etichetta: "Calcolatori", icona: "percent", tasto: "L", href: { pathname: "/(app)/calcolatori", params: { _t: adesso() } } },
  { chiave: "archivio", etichetta: "Archivio", icona: "archive", tasto: "R", href: { pathname: "/(app)/archivio", params: { tab: "documenti", _t: adesso() } } },
  { chiave: "impostazioni", etichetta: "Impostazioni", icona: "settings", tasto: "I", href: "/(app)/impostazioni", separatore: true },
];

/** Quale voce del menù e' attiva, dato il percorso e i parametri correnti. */
export function voceAttiva(pathname: string, params: Record<string, any>): string | null {
  const p = pathname.replace(/\/$/, "") || "/";
  if (p === "/" || p.startsWith("/dashboard")) return "dashboard";
  if (p.startsWith("/pratica")) return "pratiche";
  if (p.startsWith("/archivio")) return params.tab && params.tab !== "pratiche" ? "archivio" : "pratiche";
  if (p.startsWith("/clienti") || p.startsWith("/cliente")) return "clienti";
  if (p.startsWith("/calendario")) return params.view === "Settimana" || params.view === "Giorno" ? "scadenze" : "calendario";
  if (p.startsWith("/calcolatori")) return "calcolatori";
  if (p.startsWith("/impostazioni") || p.startsWith("/profilo") || p.startsWith("/team") || p.startsWith("/audit") || p.startsWith("/intestazione")) return "impostazioni";
  return null;
}

/** Titolo mostrato nell'intestazione, dato il percorso. */
export function titoloPagina(pathname: string): string {
  const p = pathname.replace(/\/$/, "") || "/";
  if (p === "/" || p.startsWith("/dashboard")) return "Dashboard";
  if (p.startsWith("/pratica")) return "Pratica";
  if (p.startsWith("/archivio")) return "Pratiche e archivio";
  if (p.startsWith("/clienti")) return "Clienti";
  if (p.startsWith("/cliente")) return "Cliente";
  if (p.startsWith("/calendario")) return "Calendario";
  if (p.startsWith("/calcolatori")) return "Calcolatori";
  if (p.startsWith("/impostazioni")) return "Impostazioni";
  if (p.startsWith("/profilo")) return "Profilo";
  if (p.startsWith("/notifiche")) return "Notifiche";
  if (p.startsWith("/team")) return "Team";
  if (p.startsWith("/audit")) return "Registro attività";
  if (p.startsWith("/intestazione")) return "Intestazione documenti";
  return "MyStudioLegale";
}

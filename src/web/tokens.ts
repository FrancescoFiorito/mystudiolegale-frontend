import type { Theme } from "@/src/theme";

// Colori del menù laterale (non sono nel tema dell'app: il menù e' navy anche
// nel tema chiaro). Valori dei bozzetti in docs/web-design.
export function coloriMenu(t: Theme) {
  const scuro = (t.mode as string) === "dark";
  return {
    sfondo: scuro ? "#0F0E0B" : "#16233E",
    testo: scuro ? "#E4DFD0" : "#DCE2EE",
    attenuato: scuro ? "#8C8676" : "#8E9BB5",
    attivo: scuro ? "#26231E" : "#22345A",
    linea: "rgba(255,255,255,0.08)",
  };
}

export const LARGHEZZA_MENU = 232;
export const LARGHEZZA_MENU_COMPATTO = 72;
export const ALTEZZA_BARRA = 60;

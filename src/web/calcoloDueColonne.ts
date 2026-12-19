import React from "react";
import { Platform } from "react-native";
import type { Theme } from "@/src/theme";

// Layout a due colonne dei calcolatori (solo web, >= 1024 px): dati a sinistra,
// risultato a destra, senza riscrivere i singoli calcolatori. Funziona cosi':
// - il contenitore comune porta `data-calc-due`;
// - la sua radice (la <View> del calcolatore) diventa una griglia a due colonne:
//   tutti i figli stanno a sinistra, il riquadro del risultato (`data-risultato`)
//   a destra, fisso in alto mentre si scorre il modulo;
// - finche' il risultato non c'e', a destra compare un riquadro segnaposto.
// Sul telefono questi attributi non vengono mai messi e il CSS non fa nulla.
export const CONTENITORE_DUE_COLONNE: any = Platform.OS === "web" ? { dataSet: { calcDue: "1" } } : {};
export const RISULTATO_WEB: any = Platform.OS === "web" ? { dataSet: { risultato: "1" } } : {};

const ID_STILE = "stile-calcolo-due-colonne";

export function useStileCalcoloDue(t: Theme, attivo: boolean) {
  React.useEffect(() => {
    if (Platform.OS !== "web" || !attivo || typeof document === "undefined") return;
    const el = document.createElement("style");
    el.id = ID_STILE;
    el.textContent = `
[data-calc-due="1"] > div { display: grid !important; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 32px; align-items: start; }
[data-calc-due="1"] > div > * { grid-column: 1; min-width: 0; }
[data-calc-due="1"] > div > [data-risultato] { grid-column: 2; grid-row: 1 / span 200; position: sticky; top: 16px; margin: 0 !important; }
[data-calc-due="1"] > div:not(:has(> [data-risultato]))::after { content: "Il risultato comparirà qui dopo aver premuto Calcola."; grid-column: 2; grid-row: 1 / span 200; position: sticky; top: 16px; box-sizing: border-box; padding: 48px 24px; text-align: center; font-size: 13px; line-height: 20px; border: 1px dashed ${t.borderStrong}; border-radius: 12px; color: ${t.onSurfaceTertiary}; }
[data-calc-due="1"] > div[data-calc-testo]:not(:has(> [data-risultato]))::after { content: attr(data-calc-testo); }
`;
    document.head.appendChild(el);
    return () => { el.remove(); };
  }, [t, attivo]);
}

// Radice del modulo di un atto-bozza: stesso schema, con un segnaposto dedicato.
export const RADICE_ATTO: any = Platform.OS === "web" ? { dataSet: { calcTesto: "L'anteprima della bozza comparirà qui dopo aver premuto Genera documento." } } : {};

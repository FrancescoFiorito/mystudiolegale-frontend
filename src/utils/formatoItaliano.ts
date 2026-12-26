// Formattazione/parsing in notazione italiana, usati dai calcolatori: punto
// per le migliaia e virgola per i decimali negli importi (es. "1.234,56"),
// giorno-mese-anno per le date mostrate all'utente, mentre backend e stato
// interno restano sempre in ISO (yyyy-mm-dd) e con il punto come separatore
// decimale, che è quello che le API si aspettano.

export function formatEuro(n: number | null | undefined): string {
  const v = Number(n) || 0;
  // useGrouping va passato esplicitamente: con "auto" (il default), il
  // locale it-IT non raggruppa le migliaia sotto le 5 cifre (es. 1234 non
  // diventa 1.234), un comportamento di Intl/ICU che si scopre solo
  // testandolo e che vanificherebbe silenziosamente la notazione italiana
  // sui gli importi più comuni.
  return `€ ${v.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true })}`;
}

// Un utente italiano digita naturalmente la virgola come separatore
// decimale su una tastiera numerica: senza questa conversione Number()
// restituirebbe NaN e il calcolo userebbe silenziosamente 0. Il punto
// viene trattato come migliaia SOLO se è presente anche una virgola
// (notazione italiana piena, es. "1.234,56"): altrimenti un valore come
// "1234.56" digitato con il punto come decimale andrebbe altrimenti letto
// come 123456.
export function parseNumeroIt(v: string | null | undefined): number {
  if (!v) return 0;
  const s = v.trim();
  if (s.includes(",")) {
    return Number(s.replace(/\./g, "").replace(",", ".")) || 0;
  }
  return Number(s) || 0;
}

// Versione rigorosa per i moduli che inviano numeri al server: restituisce null (mai un valore
// troncato) se il testo non è un numero valido. Regola italiana: con la virgola i punti sono
// migliaia e la virgola è il decimale ("10.000,50" -> 10000.5); solo punti nel formato migliaia
// ("10.000") -> migliaia; altrimenti un solo punto è decimale ("10.5" -> 10.5). Gli spazi si ignorano.
export function parseNumeroItRigoroso(v: string | null | undefined): number | null {
  const s = String(v ?? "").replace(/[\s\u00a0]/g, "");
  if (!s) return null;
  let norm: string;
  if (s.includes(",")) {
    if (!/^[+-]?(\d+|\d{1,3}(\.\d{3})+),\d+$/.test(s)) return null;
    norm = s.replace(/\./g, "").replace(",", ".");
  } else if (/^[+-]?\d{1,3}(\.\d{3})+$/.test(s)) {
    norm = s.replace(/\./g, "");
  } else if (/^[+-]?\d+(\.\d+)?$/.test(s)) {
    norm = s;
  } else {
    return null;
  }
  const n = Number(norm);
  return Number.isFinite(n) ? n : null;
}

// Come sopra, ma accetta solo numeri interi ("1,5" e "12abc" -> null).
export function parseInteroItRigoroso(v: string | null | undefined): number | null {
  const n = parseNumeroItRigoroso(v);
  return n !== null && Number.isSafeInteger(n) ? n : null;
}

// "2026-11-30" -> "30/11/2026": formato unico delle date in tutta l'app.
export function isoToDataIt(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

// Istante UTC del server ("2026-12-26T10:05:09.12+00:00") -> "26/12/2026 11:05:09", nell'ora del dispositivo.
export function istanteToDataOraIt(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(`${iso.slice(0, 19)}Z`);
  if (Number.isNaN(d.getTime())) return iso;
  const due = (n: number) => String(n).padStart(2, "0");
  return `${due(d.getDate())}/${due(d.getMonth() + 1)}/${d.getFullYear()} ${due(d.getHours())}:${due(d.getMinutes())}:${due(d.getSeconds())}`;
}

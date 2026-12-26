import React from "react";
import { View, Text } from "react-native";
import { useTheme } from "@/src/ThemeContext";
import { SPACING } from "@/src/theme";

const SEP = " · ";
const LUNGO = 70;
// "interessi € 250,00" -> ["Interessi", "€ 250,00"]; null se il pezzo non è "nome importo".
const RE_VOCE = /^(.*?\S)\s+((?:€\s*)?-?\d[\d.,]*(?:\s*[€%])?|-|—)$/;

function voce(pezzo: string): [string, string] | null {
  const m = RE_VOCE.exec(pezzo.trim());
  if (!m || m[1] === "€") return null;
  return [m[1].charAt(0).toUpperCase() + m[1].slice(1), m[2]];
}

// Righe [etichetta, valore] del risultato di un calcolatore. Le righe semplici stanno su una linea; quelle con
// più dati separati da " · " (periodi, rate, anni) diventano un blocco: titolo, dettagli e una voce per riga.
export default function RigheRisultato({ righe, testIDPrimo }: { righe: [string, string][]; testIDPrimo?: string }) {
  const { t } = useTheme();
  const colore = t.onBrandSecondary;
  const riga = { flexDirection: "row" as const, justifyContent: "space-between" as const, gap: SPACING.md };
  const etichetta = { color: colore, fontSize: 13, flex: 1, minWidth: "38%" as const };
  const valore = { color: colore, fontSize: 13, fontWeight: "800" as const, flexShrink: 1, textAlign: "right" as const, fontVariant: ["tabular-nums" as const] };
  const blocco = ([l, v]: [string, string]) => l.includes(SEP) || String(v).includes(SEP);

  return (
    <>
      {righe.map((r, i) => {
        const [l, v] = [r[0], String(r[1])];
        const testID = i === 0 ? testIDPrimo : undefined;
        if (blocco(r)) {
          const [titolo, ...dettagli] = l.split(SEP);
          const pezzi = v.split(SEP).map((p) => ({ testo: p, voce: v.includes(SEP) ? voce(p) : null }));
          const inTitolo = pezzi[0].voce || pezzi[0].testo.length > 24 ? null : pezzi[0];
          const sotto = inTitolo ? pezzi.slice(1) : pezzi;
          return (
            <View key={i} style={{ paddingVertical: SPACING.sm, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: t.borderStrong }}>
              <View style={riga}>
                <Text style={{ color: colore, fontSize: 13, fontWeight: "700", flex: 1 }}>{titolo}</Text>
                {inTitolo ? <Text testID={testID} style={valore}>{inTitolo.testo}</Text> : null}
              </View>
              {dettagli.length ? <Text style={{ color: colore, fontSize: 12, lineHeight: 17, marginTop: 2 }}>{dettagli.join(SEP)}</Text> : null}
              {sotto.map((p, j) => (
                <View key={j} style={[riga, { marginTop: 4 }]}>
                  {p.voce ? <Text style={etichetta}>{p.voce[0]}</Text> : null}
                  <Text testID={!inTitolo && j === 0 ? testID : undefined} style={p.voce ? valore : { color: colore, fontSize: 13, flex: 1 }}>{p.voce ? p.voce[1] : p.testo}</Text>
                </View>
              ))}
            </View>
          );
        }
        const totale = i > 0 && l === "Totale";
        const linea = totale || (i > 0 && blocco(righe[i - 1]));
        const lungo = v.length > LUNGO;
        return (
          <View key={i} style={[lungo ? null : riga, { paddingVertical: 4 }, linea ? { borderTopWidth: 1, borderTopColor: t.borderStrong, paddingTop: SPACING.sm, marginTop: totale ? 4 : 0 } : null]}>
            <Text style={lungo ? { color: colore, fontSize: 13 } : [etichetta, totale ? { fontSize: 15, fontWeight: "800" } : null]}>{l}</Text>
            <Text testID={testID} style={[valore, lungo ? { textAlign: "left", marginTop: 2 } : null, totale ? { fontSize: 16 } : null]}>{v}</Text>
          </View>
        );
      })}
    </>
  );
}

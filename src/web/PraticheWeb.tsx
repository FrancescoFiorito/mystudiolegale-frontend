import React from "react";
import { View, Text } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useTheme } from "@/src/ThemeContext";
import { api } from "@/src/api";
import { nomeCliente } from "@/src/utils/cliente";
import { formatEuro, isoToDataIt } from "@/src/utils/formatoItaliano";
import PraticaDettaglio from "@/src/components/PraticaDettaglio";
import ListaDettaglio, { RigaElenco } from "./ListaDettaglio";

const STATI = ["Tutte", "Aperta", "Chiusa", "Archiviata"];

// Vista Pratiche per web >= 1024 px: elenco a sinistra, dettaglio a destra.
export default function PraticheWeb({ idIniziale, statoIniziale }: { idIniziale?: string; statoIniziale?: string }) {
  const router = useRouter();
  const { t } = useTheme();
  const [items, setItems] = React.useState<any[] | null>(null);
  const [q, setQ] = React.useState("");
  const [stato, setStato] = React.useState(statoIniziale && STATI.includes(statoIniziale) ? statoIniziale : "Tutte");
  const [sel, setSel] = React.useState<string | undefined>(idIniziale);

  React.useEffect(() => { if (idIniziale) setSel(idIniziale); }, [idIniziale]);
  React.useEffect(() => { if (statoIniziale && STATI.includes(statoIniziale)) setStato(statoIniziale); }, [statoIniziale]);

  const carica = React.useCallback(() => { api.get("/pratiche").then(setItems).catch(() => setItems((i) => i ?? [])); }, []);
  useFocusEffect(React.useCallback(() => { carica(); }, [carica]));

  const statoColor = (st: string) => (st === "Aperta" ? t.success : st === "Chiusa" ? t.error : t.onSurfaceTertiary);
  const filtrate = React.useMemo(() => {
    const n = q.trim().toLowerCase();
    return (items || []).filter((p) => (stato === "Tutte" || p.stato === stato) && (!n || [p.oggetto, p.controparte, p.tribunale, p.numero, p.cliente && nomeCliente(p.cliente)].some((c) => String(c ?? "").toLowerCase().includes(n))));
  }, [items, q, stato]);

  // Se non c'e' una selezione valida, apre la prima pratica dell'elenco.
  React.useEffect(() => {
    if (!items) return;
    if (sel && items.some((p) => p.id === sel)) return;
    if (!sel || !items.some((p) => p.id === sel)) setSel(filtrate[0]?.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, filtrate.length]);

  const filtri = STATI.map((s) => ({ chiave: s, etichetta: s, conteggio: s === "Tutte" ? items?.length ?? 0 : (items || []).filter((p) => p.stato === s).length }));

  return (
    <ListaDettaglio
      q={q} onQ={setQ} placeholder="Cerca pratica, cliente, controparte…" searchTestID="pratiche-search"
      azione={{ etichetta: "Nuova pratica", testID: "azione-nuova-pratica", onPress: () => router.push({ pathname: "/(app)/dashboard", params: { nuova: "1", _t: String(Date.now()) } }) }}
      filtri={filtri} filtro={stato} onFiltro={setStato}
      caricamento={!items} vuoto="Nessuna pratica"
      righe={filtrate.map((p) => (
        <RigaElenco
          key={p.id} testID={`pratica-${p.id}`} selezionata={p.id === sel} onPress={() => setSel(p.id)}
          icona={<Feather name="folder" size={16} color={t.brand} />}
          titolo={p.oggetto}
          sotto={[p.cliente && nomeCliente(p.cliente), p.controparte && `c/ ${p.controparte}`].filter(Boolean).join(" · ") || undefined}
          meta={<Text numberOfLines={1} style={{ color: t.onSurfaceTertiary, fontSize: 11.5 }}>{[p.tribunale, p.created_at && `dal ${isoToDataIt(p.created_at.slice(0, 10))}`].filter(Boolean).join(" · ")}</Text>}
          destra={<>
            <View style={{ backgroundColor: statoColor(p.stato) + "22", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 }}><Text style={{ color: statoColor(p.stato), fontSize: 11, fontWeight: "700" }}>{p.stato}</Text></View>
            {p.valore_causa ? <Text style={{ color: t.onSurfaceTertiary, fontSize: 11.5, fontVariant: ["tabular-nums"] }}>{formatEuro(p.valore_causa)}</Text> : null}
          </>}
        />
      ))}
      dettaglio={sel ? <PraticaDettaglio key={sel} id={sel} embedded onEliminata={() => { setSel(undefined); carica(); }} /> : null}
      vuotoDettaglio="Seleziona una pratica"
    />
  );
}

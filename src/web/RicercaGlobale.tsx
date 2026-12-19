import React from "react";
import { View, Text, TextInput, Pressable, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTheme } from "@/src/ThemeContext";
import { api } from "@/src/api";
import { nomeCliente } from "@/src/utils/cliente";
import { isoToDataIt } from "@/src/utils/formatoItaliano";
import { useHoverRitardato } from "./useHoverRitardato";

type Voce = { chiave: string; gruppo: string; icona: any; titolo: string; sotto?: string; vai: () => void };

export type RicercaGlobaleRef = { focus: () => void };

// Ricerca globale nella barra in alto, su pratiche, clienti e scadenze.
// Si scrive direttamente nel campo; i risultati compaiono in un elenco sotto.
// Ctrl K porta il cursore nel campo. Gli elenchi si caricano quando il campo
// riceve il cursore e si filtrano in locale mentre si digita.
const RicercaGlobale = React.forwardRef<RicercaGlobaleRef>(function RicercaGlobale(_props, ref) {
  const { t } = useTheme();
  const router = useRouter();
  const input = React.useRef<TextInput>(null);
  const [aperta, setAperta] = React.useState(false);
  const [q, setQ] = React.useState("");
  const hover = useHoverRitardato();
  React.useImperativeHandle(ref, () => ({ focus: () => input.current?.focus() }), []);
  const onChiudi = React.useCallback(() => { setAperta(false); setQ(""); input.current?.blur(); }, []);
  const [sel, setSel] = React.useState(0);
  const [dati, setDati] = React.useState<{ pratiche: any[]; clienti: any[]; scadenze: any[] }>({ pratiche: [], clienti: [], scadenze: [] });
  const [caricamento, setCaricamento] = React.useState(false);

  React.useEffect(() => {
    if (!aperta) return;
    setSel(0);
    let annullato = false;
    setCaricamento(true);
    Promise.all([
      api.get("/pratiche").catch(() => []),
      api.get("/clienti").catch(() => []),
      api.get("/scadenze").catch(() => []),
    ]).then(([pratiche, clienti, scadenze]) => {
      if (annullato) return;
      setDati({ pratiche: pratiche || [], clienti: clienti || [], scadenze: scadenze || [] });
      setCaricamento(false);
    });
    return () => { annullato = true; };
  }, [aperta]);

  const voci: Voce[] = React.useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return [];
    const corrisponde = (...campi: any[]) => !n || campi.some((c) => String(c ?? "").toLowerCase().includes(n));
    const out: Voce[] = [];
    dati.pratiche.filter((p) => corrisponde(p.oggetto, p.controparte, p.numero, p.tribunale)).slice(0, 6).forEach((p) =>
      out.push({ chiave: `p-${p.id}`, gruppo: "Pratiche", icona: "folder", titolo: p.oggetto, sotto: [p.controparte && `c/ ${p.controparte}`, p.tribunale].filter(Boolean).join(" · "), vai: () => router.push({ pathname: "/(app)/pratica/[id]", params: { id: p.id } }) }));
    dati.clienti.filter((c) => corrisponde(nomeCliente(c), c.email, c.codice_fiscale, c.partita_iva)).slice(0, 6).forEach((c) =>
      out.push({ chiave: `c-${c.id}`, gruppo: "Clienti", icona: "user", titolo: nomeCliente(c), sotto: c.email || c.telefono || undefined, vai: () => router.push({ pathname: "/(app)/cliente/[id]", params: { id: c.id } }) }));
    dati.scadenze.filter((s) => !s.completata && corrisponde(s.titolo, s.categoria)).sort((a, b) => String(a.data).localeCompare(String(b.data))).slice(0, 6).forEach((s) =>
      out.push({ chiave: `s-${s.id}`, gruppo: "Scadenze", icona: "clock", titolo: s.titolo, sotto: isoToDataIt(s.data), vai: () => router.push({ pathname: "/(app)/calendario", params: { view: "Mese", day: s.data, _t: String(Date.now()) } }) }));
    return out;
  }, [q, dati, router]);

  React.useEffect(() => { setSel(0); }, [q]);

  const scegli = (v?: Voce) => {
    if (!v) return;
    onChiudi();
    v.vai();
  };

  const onKeyPress = (e: any) => {
    const k = e.nativeEvent?.key;
    if (k === "Escape") onChiudi();
    else if (k === "ArrowDown") { e.preventDefault?.(); setSel((i) => Math.min(i + 1, voci.length - 1)); }
    else if (k === "ArrowUp") { e.preventDefault?.(); setSel((i) => Math.max(i - 1, 0)); }
    else if (k === "Enter") scegli(voci[sel]);
  };

  const mostraElenco = aperta && q.trim().length > 0;

  return (
    <View style={{ flex: 1, maxWidth: 520, marginHorizontal: "auto" as any, position: "relative", zIndex: 20 }}>
      <Pressable testID="ricerca-globale" onPress={() => input.current?.focus()} onHoverIn={hover.onHoverIn} onHoverOut={hover.onHoverOut} style={{ height: 36, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 12, borderRadius: 9, borderWidth: 1, borderColor: aperta ? t.brand : t.border, backgroundColor: aperta ? t.surface : t.surfaceSecondary }}>
        <Feather name="search" size={15} color={t.onSurfaceTertiary} />
        <TextInput
          ref={input}
          testID="ricerca-input"
          accessibilityLabel="Cerca pratiche, clienti, scadenze"
          value={q}
          onChangeText={setQ}
          onFocus={() => setAperta(true)}
          onBlur={() => setTimeout(() => setAperta(false), 150)}
          onKeyPress={onKeyPress}
          placeholder="Cerca pratiche, clienti, scadenze…"
          placeholderTextColor={t.onSurfaceTertiary}
          style={[{ flex: 1, fontSize: 13, color: t.onSurface, height: 34 }, { outlineStyle: "none" } as any]}
        />
        {hover.visibile && !aperta ? (
          <Text style={{ color: t.onSurfaceSecondary, fontSize: 10.5, fontWeight: "600", borderWidth: 1, borderColor: t.borderStrong, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1, backgroundColor: t.surface }}>Ctrl K</Text>
        ) : null}
      </Pressable>
      {mostraElenco ? (
        <View testID="ricerca-risultati" style={{ position: "absolute", top: 42, left: 0, right: 0, maxHeight: 440, backgroundColor: t.surface, borderRadius: 12, borderWidth: 1, borderColor: t.borderStrong, overflow: "hidden", shadowColor: "#0B1220", shadowOpacity: 0.18, shadowRadius: 28, shadowOffset: { width: 0, height: 12 } }}>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 440 }}>
            {voci.length === 0 ? (
              <Text style={{ color: t.onSurfaceTertiary, padding: 20, textAlign: "center" }}>{caricamento ? "Caricamento…" : "Nessun risultato"}</Text>
            ) : (
              voci.map((v, i) => (
                <React.Fragment key={v.chiave}>
                  {i === 0 || voci[i - 1].gruppo !== v.gruppo ? (
                    <Text style={{ color: t.onSurfaceTertiary, fontSize: 10.5, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase", paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4 }}>{v.gruppo}</Text>
                  ) : null}
                  <Pressable testID={`ricerca-voce-${v.chiave}`} accessibilityRole="button" onPress={() => scegli(v)} onHoverIn={() => setSel(i)} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: i === sel ? t.brandSecondary : "transparent", borderLeftWidth: 3, borderLeftColor: i === sel ? t.gold : "transparent" }}>
                    <Feather name={v.icona} size={15} color={t.onSurfaceSecondary} />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ color: t.onSurface, fontWeight: "600", fontSize: 13 }}>{v.titolo}</Text>
                      {v.sotto ? <Text numberOfLines={1} style={{ color: t.onSurfaceTertiary, fontSize: 11.5 }}>{v.sotto}</Text> : null}
                    </View>
                  </Pressable>
                </React.Fragment>
              ))
            )}
            <View style={{ height: 6 }} />
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
});

export default RicercaGlobale;

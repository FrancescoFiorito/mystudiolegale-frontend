import React from "react";
import { View, Text, TextInput, Pressable, Modal, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTheme } from "@/src/ThemeContext";
import { api } from "@/src/api";
import { nomeCliente } from "@/src/utils/cliente";
import { isoToDataIt } from "@/src/utils/formatoItaliano";
import { FONT } from "@/src/theme";

type Voce = { chiave: string; gruppo: string; icona: any; titolo: string; sotto?: string; vai: () => void };

// Ricerca globale (Ctrl K) su pratiche, clienti e scadenze. Carica gli elenchi
// una volta all'apertura e filtra in locale mentre si digita.
export default function CommandPalette({ aperta, onChiudi }: { aperta: boolean; onChiudi: () => void }) {
  const { t } = useTheme();
  const router = useRouter();
  const [q, setQ] = React.useState("");
  const [sel, setSel] = React.useState(0);
  const [dati, setDati] = React.useState<{ pratiche: any[]; clienti: any[]; scadenze: any[] }>({ pratiche: [], clienti: [], scadenze: [] });
  const [caricamento, setCaricamento] = React.useState(false);

  React.useEffect(() => {
    if (!aperta) return;
    setQ("");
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

  return (
    <Modal visible={aperta} transparent animationType="fade" onRequestClose={onChiudi}>
      <Pressable testID="palette-sfondo" onPress={onChiudi} accessibilityLabel="Chiudi la ricerca" style={{ flex: 1, backgroundColor: "rgba(10,14,24,0.45)", alignItems: "center", paddingTop: 110 }}>
        <Pressable onPress={() => {}} style={{ width: 600, maxWidth: "92%", maxHeight: 520, backgroundColor: t.surface, borderRadius: 14, borderWidth: 1, borderColor: t.borderStrong, overflow: "hidden", shadowColor: "#0B1220", shadowOpacity: 0.25, shadowRadius: 40, shadowOffset: { width: 0, height: 16 } }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, height: 52, borderBottomWidth: 1, borderBottomColor: t.border }}>
            <Feather name="search" size={17} color={t.onSurfaceTertiary} />
            <TextInput
              testID="palette-input"
              autoFocus
              value={q}
              onChangeText={setQ}
              onKeyPress={onKeyPress}
              placeholder="Cerca pratiche, clienti, scadenze…"
              placeholderTextColor={t.onSurfaceTertiary}
              style={[{ flex: 1, fontSize: 15, color: t.onSurface }, { outlineStyle: "none" } as any]}
            />
            <Text style={{ color: t.onSurfaceTertiary, fontSize: 11, borderWidth: 1, borderColor: t.borderStrong, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1 }}>Esc</Text>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 450 }}>
            {voci.length === 0 ? (
              <Text style={{ color: t.onSurfaceTertiary, padding: 24, textAlign: "center" }}>{caricamento ? "Caricamento…" : q.trim() ? "Nessun risultato" : "Nessun elemento"}</Text>
            ) : (
              voci.map((v, i) => (
                <React.Fragment key={v.chiave}>
                  {i === 0 || voci[i - 1].gruppo !== v.gruppo ? (
                    <Text style={{ color: t.onSurfaceTertiary, fontSize: 10.5, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase", paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 }}>{v.gruppo}</Text>
                  ) : null}
                  <Pressable testID={`palette-voce-${v.chiave}`} accessibilityRole="button" onPress={() => scegli(v)} onHoverIn={() => setSel(i)} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 9, backgroundColor: i === sel ? t.brandSecondary : "transparent", borderLeftWidth: 3, borderLeftColor: i === sel ? t.gold : "transparent" }}>
                    <Feather name={v.icona} size={16} color={t.onSurfaceSecondary} />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ color: t.onSurface, fontWeight: "600", fontSize: 13.5 }}>{v.titolo}</Text>
                      {v.sotto ? <Text numberOfLines={1} style={{ color: t.onSurfaceTertiary, fontSize: 12 }}>{v.sotto}</Text> : null}
                    </View>
                    {i === sel ? <Text style={{ color: t.onSurfaceTertiary, fontSize: 11 }}>Invio ↵</Text> : null}
                  </Pressable>
                </React.Fragment>
              ))
            )}
            <View style={{ height: 8 }} />
          </ScrollView>
          <View style={{ flexDirection: "row", gap: 16, paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1, borderTopColor: t.border, backgroundColor: t.surfaceSecondary }}>
            <Text style={{ color: t.onSurfaceTertiary, fontSize: 11, fontFamily: FONT.mono }}>↑↓ per muoversi</Text>
            <Text style={{ color: t.onSurfaceTertiary, fontSize: 11 }}>Invio per aprire</Text>
            <Text style={{ color: t.onSurfaceTertiary, fontSize: 11 }}>Esc per chiudere</Text>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

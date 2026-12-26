import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { avviso } from "@/src/utils/avviso";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import { useTheme } from "@/src/ThemeContext";
import { api } from "@/src/api";
import { SPACING, RADIUS, SHADOW } from "@/src/theme";
import Header from "@/src/components/Header";
import { useIsWide } from "@/src/web/useIsWide";
import Leggibile from "@/src/web/Leggibile";
import TabellaWeb from "@/src/web/TabellaWeb";
import { istanteToDataOraIt } from "@/src/utils/formatoItaliano";

const ENTITA = ["", "pratica", "cliente", "documento", "parcella", "cartella", "team", "utente"];

const AZIONE_ICON: Record<string, string> = {
  creata: "plus-circle", creato: "plus-circle", modificata: "edit-2", modificato: "edit-2",
  eliminata: "trash-2", eliminato: "trash-2", caricato: "upload", login: "log-in",
  registrazione: "user-plus", emessa: "check-circle",
};

export default function AuditLog() {
  const { t } = useTheme();
  const router = useRouter();
  const wide = useIsWide();
  const [logs, setLogs] = React.useState<any[]>([]);
  const [filtro, setFiltro] = React.useState("");

  const load = React.useCallback(async () => {
    try {
      const q = filtro ? `?entita=${filtro}` : "";
      setLogs(await api.get(`/audit-log${q}`));
    } catch (e: any) {
      avviso("Accesso negato", e.message || "Non hai i permessi per vedere il registro attività");
      router.back();
    }
  }, [filtro, router]);

  // useFocusEffect invece di useEffect: tornando su questa schermata deve
  // comparire l'attivita' registrata nel frattempo.
  useFocusEffect(React.useCallback(() => { load(); }, [load]));

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.surfaceSecondary }}>
      {!wide && <Header variant="hero" title="Registro attività" onBack={() => router.back()} />}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 52 }} contentContainerStyle={{ paddingHorizontal: wide ? 26 : SPACING.lg, gap: 8, alignItems: "center", height: 52 }}>
        {ENTITA.map((e) => (
          <Pressable key={e} accessibilityRole="radio" accessibilityLabel={e || "Tutto"} accessibilityState={{ checked: filtro === e }} onPress={() => setFiltro(e)} style={{ flexShrink: 0, paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.pill, backgroundColor: filtro === e ? t.brand : t.surfaceSecondary, borderWidth: 1, borderColor: t.border }}>
            <Text style={{ color: filtro === e ? t.onBrand : t.onSurfaceSecondary, fontSize: 12, textTransform: "capitalize" }}>{e || "Tutto"}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={{ padding: wide ? 26 : SPACING.lg, paddingTop: wide ? 4 : 0, paddingBottom: SPACING.xxxl }}>
        {wide ? (
          <Leggibile max={1100}>
            <TabellaWeb
              testID="audit-tabella"
              righe={logs}
              chiaveRiga={(l) => l.id}
              vuoto="Nessuna attività registrata"
              colonne={[
                { chiave: "data", titolo: "Data e ora", larghezza: 160, render: (l) => <Text style={{ color: t.onSurfaceSecondary, fontSize: 12.5, fontVariant: ["tabular-nums"] }}>{istanteToDataOraIt(l.created_at)}</Text> },
                { chiave: "utente", titolo: "Utente", flex: 1.3, render: (l) => <Text numberOfLines={1} style={{ color: t.onSurface, fontSize: 13, fontWeight: "600" }}>{l.user_email}</Text> },
                { chiave: "azione", titolo: "Azione", larghezza: 150, render: (l) => (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Feather name={(AZIONE_ICON[l.azione] || "activity") as any} size={14} color={t.brand} />
                    <Text style={{ color: t.onSurface, fontSize: 13, textTransform: "capitalize" }}>{l.azione}</Text>
                  </View>
                ) },
                { chiave: "entita", titolo: "Elemento", larghezza: 110, render: (l) => <Text style={{ color: t.onSurfaceSecondary, fontSize: 13, textTransform: "capitalize" }}>{l.entita}</Text> },
                { chiave: "dettagli", titolo: "Dettagli", flex: 2, render: (l) => <Text numberOfLines={2} style={{ color: t.onSurfaceSecondary, fontSize: 13 }}>{l.dettagli || "—"}</Text> },
              ]}
            />
          </Leggibile>
        ) : null}
        {!wide && logs.length === 0 ? <Text style={{ color: t.onSurfaceTertiary, fontStyle: "italic", textAlign: "center", marginTop: SPACING.xl }}>Nessuna attività registrata</Text> : null}
        {!wide && logs.map((l) => (
          <View key={l.id} style={[s.row, { backgroundColor: t.surface }, SHADOW.card]}>
            <View style={[s.iconWrap, { backgroundColor: t.brandTertiary }]}>
              <Feather name={(AZIONE_ICON[l.azione] || "activity") as any} size={16} color={t.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.onSurface, fontSize: 13 }}>
                <Text style={{ fontWeight: "700" }}>{l.user_email}</Text> · {l.azione} · {l.entita}
              </Text>
              {l.dettagli ? <Text style={{ color: t.onSurfaceSecondary, fontSize: 12, marginTop: 2 }}>{l.dettagli}</Text> : null}
              <Text style={{ color: t.onSurfaceTertiary, fontSize: 11, marginTop: 2, fontVariant: ["tabular-nums"] }}>{istanteToDataOraIt(l.created_at)}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  roundBtn: { width: 38, height: 38, borderRadius: RADIUS.pill, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", gap: SPACING.md, padding: SPACING.md, borderRadius: RADIUS.lg, marginBottom: SPACING.sm, alignItems: "flex-start" },
  iconWrap: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
});

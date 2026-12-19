import React from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/src/ThemeContext";
import { FONT } from "@/src/theme";

export type Chip = { testo: string; colore: string; onPress?: () => void; testID?: string };
export type AzioneTestata = { icona: string; etichetta: string; testID: string; colore?: string; onPress: () => void };
export type Fatto = { etichetta: string; valore?: string };

// Testata del pannello di dettaglio (bozzetti 02 e 03): occhiello, titolo serif,
// chip di stato, azioni, riepilogo in 4 campi e tab con filetto oro.
export default function TestataDettaglio({ occhiello, titolo, chips, azioni, fatti, tabs, tabAttiva, onTab }: {
  occhiello: string; titolo: string; chips?: Chip[]; azioni?: AzioneTestata[]; fatti?: Fatto[];
  tabs?: { chiave: string; conteggio?: number }[]; tabAttiva?: string; onTab?: (k: string) => void;
}) {
  const { t } = useTheme();
  return (
    <View style={{ backgroundColor: t.surface, borderBottomWidth: 1, borderBottomColor: t.border }}>
      <View style={{ paddingHorizontal: 24, paddingTop: 18, paddingBottom: tabs ? 12 : 16 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: t.onSurfaceTertiary, fontSize: 10.5, fontWeight: "700", letterSpacing: 1.3, textTransform: "uppercase" }}>{occhiello}</Text>
            <Text numberOfLines={2} accessibilityRole="header" style={{ color: t.onSurface, fontFamily: FONT.serif, fontSize: 24, lineHeight: 30, marginTop: 4 }}>{titolo}</Text>
            {chips && chips.length ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                {chips.map((c, i) => (
                  <Pressable key={i} testID={c.testID} disabled={!c.onPress} accessibilityRole={c.onPress ? "button" : undefined} accessibilityLabel={c.onPress ? "Cambia stato" : undefined} onPress={c.onPress} style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: c.colore + "22" }}>
                    <Text style={{ color: c.colore, fontSize: 11.5, fontWeight: "700" }}>{c.testo}</Text>
                    {c.onPress ? <Feather name="chevron-down" size={11} color={c.colore} /> : null}
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(azioni || []).map((a) => (
              <Pressable key={a.testID} testID={a.testID} accessibilityRole="button" accessibilityLabel={a.etichetta} onPress={a.onPress} style={{ flexDirection: "row", alignItems: "center", gap: 7, height: 30, paddingHorizontal: 11, borderRadius: 8, borderWidth: 1, borderColor: t.borderStrong, backgroundColor: t.surface }}>
                <Feather name={a.icona as any} size={14} color={a.colore || t.onSurface} />
                <Text style={{ color: a.colore || t.onSurface, fontSize: 12, fontWeight: "600" }}>{a.etichetta}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        {fatti && fatti.length ? (
          <View style={{ flexDirection: "row", marginTop: 14, borderWidth: 1, borderColor: t.border, borderRadius: 10, backgroundColor: t.surfaceSecondary }}>
            {fatti.map((f, i) => (
              <View key={f.etichetta} style={{ flex: 1, minWidth: 0, paddingHorizontal: 14, paddingVertical: 9, borderRightWidth: i === fatti.length - 1 ? 0 : 1, borderRightColor: t.border }}>
                <Text style={{ color: t.onSurfaceTertiary, fontSize: 10.5, fontWeight: "700", letterSpacing: 0.9, textTransform: "uppercase", marginBottom: 2 }}>{f.etichetta}</Text>
                <Text numberOfLines={1} style={{ color: t.onSurface, fontSize: 13, fontWeight: "600", fontVariant: ["tabular-nums"] }}>{f.valore || "—"}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      {tabs && tabs.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 2 }}>
          {tabs.map((tb) => {
            const on = tb.chiave === tabAttiva;
            return (
              <Pressable key={tb.chiave} testID={`tab-${tb.chiave}`} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onTab?.(tb.chiave)} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 2, borderBottomColor: on ? t.gold : "transparent", marginBottom: -1 }}>
                <Text style={{ color: on ? t.brand : t.onSurfaceSecondary, fontWeight: "600", fontSize: 13 }}>{tb.chiave}</Text>
                {tb.conteggio ? (
                  <View style={{ backgroundColor: t.surfaceTertiary, borderRadius: 8, paddingHorizontal: 6 }}>
                    <Text style={{ color: t.onSurfaceSecondary, fontSize: 10.5, lineHeight: 16 }}>{tb.conteggio}</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

import React from "react";
import { View, Text, TextInput, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/src/ThemeContext";
import { useMenuCompatto } from "./useIsWide";

export type FiltroChip = { chiave: string; etichetta: string; conteggio?: number };

// Struttura "come Mail": elenco a sinistra (420 px, 360 sotto 1280 px) con
// ricerca e filtri, dettaglio a destra. Il contenuto delle righe lo decide chi lo usa.
export default function ListaDettaglio({ q, onQ, placeholder, searchTestID, filtri, filtro, onFiltro, caricamento, vuoto, righe, dettaglio, vuotoDettaglio, azione }: {
  q: string; onQ: (v: string) => void; placeholder: string; searchTestID: string;
  filtri?: FiltroChip[]; filtro?: string; onFiltro?: (k: string) => void;
  caricamento: boolean; vuoto: string; righe: React.ReactNode[];
  dettaglio: React.ReactNode | null; vuotoDettaglio: string;
  /** Pulsante "Nuovo…" accanto alla ricerca, come "Nuovo evento" nel calendario. */
  azione?: { etichetta: string; testID: string; onPress: () => void };
}) {
  const { t } = useTheme();
  const compatto = useMenuCompatto();
  return (
    <View style={{ flex: 1, flexDirection: "row", backgroundColor: t.surfaceSecondary }}>
      <View style={{ width: compatto ? 360 : 420, backgroundColor: t.surface, borderRightWidth: 1, borderRightColor: t.border }}>
        <View style={{ padding: 12, paddingHorizontal: 14, gap: 10, borderBottomWidth: 1, borderBottomColor: t.border }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, height: 34, paddingHorizontal: 11, borderRadius: 8, borderWidth: 1, borderColor: t.border, backgroundColor: t.surfaceSecondary }}>
              <Feather name="search" size={14} color={t.onSurfaceTertiary} />
              <TextInput testID={searchTestID} accessibilityLabel={placeholder} value={q} onChangeText={onQ} placeholder={placeholder} placeholderTextColor={t.onSurfaceTertiary} style={[{ flex: 1, color: t.onSurface, fontSize: 13 }, { outlineStyle: "none" } as any]} />
            </View>
            {azione ? (
              <Pressable testID={azione.testID} accessibilityRole="button" accessibilityLabel={azione.etichetta} onPress={azione.onPress} style={{ height: 34, paddingHorizontal: 12, borderRadius: 9, backgroundColor: t.brand, flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Feather name="plus" size={15} color={t.onBrand} />
                <Text style={{ color: t.onBrand, fontWeight: "600", fontSize: 13 }}>{azione.etichetta}</Text>
              </Pressable>
            ) : null}
          </View>
          {filtri && filtri.length ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {filtri.map((f) => {
                const on = f.chiave === filtro;
                return (
                  <Pressable key={f.chiave} testID={`filtro-${f.chiave}`} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onFiltro?.(f.chiave)} style={{ paddingHorizontal: 11, paddingVertical: 3, borderRadius: 999, backgroundColor: on ? t.brand : t.surfaceTertiary }}>
                    <Text style={{ color: on ? t.onBrand : t.onSurfaceSecondary, fontSize: 11.5, fontWeight: "600" }}>{f.etichetta}{f.conteggio !== undefined ? ` ${f.conteggio}` : ""}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
        <ScrollView>
          {caricamento ? <ActivityIndicator color={t.brand} style={{ margin: 24 }} /> : righe.length === 0 ? (
            <Text style={{ color: t.onSurfaceTertiary, padding: 24, textAlign: "center" }}>{vuoto}</Text>
          ) : righe}
        </ScrollView>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        {dettaglio ?? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Feather name="inbox" size={36} color={t.onSurfaceTertiary} />
            <Text style={{ color: t.onSurfaceTertiary }}>{vuotoDettaglio}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

// Riga dell'elenco: riquadro con icona/iniziali, titolo, sottotitolo e (a destra) un'info + un chip.
export function RigaElenco({ testID, selezionata, onPress, icona, titolo, sotto, meta, destra }: {
  testID: string; selezionata: boolean; onPress: () => void; icona: React.ReactNode; titolo: string; sotto?: string; meta?: React.ReactNode; destra?: React.ReactNode;
}) {
  const { t } = useTheme();
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={titolo} accessibilityState={{ selected: selezionata }} onPress={onPress} style={({ hovered }: any) => ({ flexDirection: "row", gap: 11, paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: t.divider, backgroundColor: selezionata ? t.brandSecondary : hovered ? t.surfaceSecondary : "transparent" })}>
      {selezionata ? <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, backgroundColor: t.gold }} /> : null}
      <View style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: selezionata ? t.surface : t.brandSecondary, alignItems: "center", justifyContent: "center" }}>{icona}</View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: t.onSurface, fontSize: 13, fontWeight: "700" }}>{titolo}</Text>
        {sotto ? <Text numberOfLines={1} style={{ color: t.onSurfaceSecondary, fontSize: 12, marginTop: 1 }}>{sotto}</Text> : null}
        {meta ? <View style={{ marginTop: 4 }}>{meta}</View> : null}
      </View>
      {destra ? <View style={{ alignItems: "flex-end", gap: 5 }}>{destra}</View> : null}
    </Pressable>
  );
}

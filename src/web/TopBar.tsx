import React from "react";
import { View, Text, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/src/ThemeContext";
import { FONT } from "@/src/theme";
import { ALTEZZA_BARRA } from "./tokens";

export type AzionePrimaria = { etichetta: string; testID: string; onPress: () => void };

// Intestazione dei bozzetti: breadcrumb con lo studio + titolo serif, ricerca
// globale, campanella notifiche e azione primaria della schermata.
export default function TopBar({ titolo, studio, ricerca, onNotifiche, azione }: { titolo: string; studio?: string; ricerca: React.ReactNode; onNotifiche: () => void; azione?: AzionePrimaria | null }) {
  const { t } = useTheme();
  return (
    <View testID="barra-superiore" style={{ zIndex: 10, height: ALTEZZA_BARRA, flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 24, backgroundColor: t.surface, borderBottomWidth: 1, borderBottomColor: t.border }}>
      <View style={{ minWidth: 150 }}>
        {studio ? <Text numberOfLines={1} style={{ color: t.onSurfaceTertiary, fontSize: 12 }}>{studio}</Text> : null}
        <Text accessibilityRole="header" numberOfLines={1} style={{ color: t.onSurface, fontFamily: FONT.serif, fontSize: 22, lineHeight: 28 }}>{titolo}</Text>
      </View>
      {ricerca}
      <Pressable testID="notifiche-btn" accessibilityRole="button" accessibilityLabel="Notifiche" onPress={onNotifiche} style={{ width: 36, height: 36, borderRadius: 9, borderWidth: 1, borderColor: t.border, backgroundColor: t.surface, alignItems: "center", justifyContent: "center" }}>
        <Feather name="bell" size={16} color={t.onSurfaceSecondary} />
      </Pressable>
      {azione ? (
        <Pressable testID={azione.testID} accessibilityRole="button" onPress={azione.onPress} style={{ height: 36, paddingHorizontal: 14, borderRadius: 9, backgroundColor: t.brand, flexDirection: "row", alignItems: "center", gap: 7 }}>
          <Feather name="plus" size={15} color={t.onBrand} />
          <Text style={{ color: t.onBrand, fontWeight: "600", fontSize: 13 }}>{azione.etichetta}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

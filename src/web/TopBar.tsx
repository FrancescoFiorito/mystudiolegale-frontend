import React from "react";
import { View, Text, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/src/ThemeContext";
import { FONT } from "@/src/theme";
import { ALTEZZA_BARRA } from "./tokens";

// Intestazione dei bozzetti: breadcrumb con lo studio + titolo serif, ricerca
// globale e campanella notifiche. I pulsanti "Nuovo…" stanno nelle
// schermate, non qui.
export default function TopBar({ titolo, studio, ricerca, onNotifiche }: { titolo: string; studio?: string; ricerca: React.ReactNode; onNotifiche: () => void }) {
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
    </View>
  );
}

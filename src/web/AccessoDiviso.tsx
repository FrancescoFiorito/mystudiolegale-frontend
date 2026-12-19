import React from "react";
import { View, Text, Image, Pressable, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/src/ThemeContext";
import { FONT } from "@/src/theme";
import { coloriMenu } from "./tokens";

type Props = {
  titolo: string;
  sottotitolo?: string;
  onIndietro?: () => void;
  children: React.ReactNode;
};

// Pagina di accesso del layout desktop (solo web, >= 1024 px): a sinistra il
// pannello col marchio, a destra il modulo centrato (max 420 px).
export default function AccessoDiviso({ titolo, sottotitolo, onIndietro, children }: Props) {
  const { t } = useTheme();
  const c = coloriMenu(t);
  const scuro = (t.mode as string) === "dark";
  return (
    <View style={{ flex: 1, flexDirection: "row", backgroundColor: t.surface }}>
      <View testID="accesso-pannello-marchio" style={{ flex: 5, backgroundColor: c.sfondo, justifyContent: "space-between", padding: 56, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Image source={scuro ? require("@/assets/images/icon-dark.png") : require("@/assets/images/icon.png")} style={{ width: 48, height: 48, borderRadius: 12 }} resizeMode="contain" accessible={false} />
          <Text style={{ color: c.testo, fontFamily: FONT.serif, fontSize: 24 }}>MyStudioLegale</Text>
        </View>
        <View style={{ maxWidth: 520 }}>
          <View style={{ width: 56, height: 3, backgroundColor: t.gold, marginBottom: 28 }} />
          <Text style={{ color: "#FFFEFB", fontFamily: FONT.serif, fontSize: 40, lineHeight: 52 }}>Il gestionale per lo studio legale</Text>
          <Text style={{ color: c.attenuato, fontSize: 16, lineHeight: 26, marginTop: 20 }}>
            Pratiche, clienti, scadenze e atti in un unico posto, sempre in ordine e a portata di mano.
          </Text>
        </View>
        <Text style={{ color: c.attenuato, fontSize: 12 }}>© MyStudioLegale</Text>
      </View>
      <ScrollView style={{ flex: 6, minWidth: 0 }} contentContainerStyle={{ flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 40 }} keyboardShouldPersistTaps="handled">
        <View style={{ width: "100%", maxWidth: 420 }}>
          {onIndietro ? (
            <Pressable testID="back-btn" accessibilityRole="button" accessibilityLabel="Indietro" onPress={onIndietro} style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 24, alignSelf: "flex-start" }}>
              <Feather name="arrow-left" size={16} color={t.onSurfaceSecondary} />
              <Text style={{ color: t.onSurfaceSecondary, fontSize: 13 }}>Indietro</Text>
            </Pressable>
          ) : null}
          <Text accessibilityRole="header" style={{ color: t.onSurface, fontFamily: FONT.serif, fontSize: 30, lineHeight: 38 }}>{titolo}</Text>
          {sottotitolo ? <Text style={{ color: t.onSurfaceSecondary, fontSize: 14, lineHeight: 21, marginTop: 8 }}>{sottotitolo}</Text> : null}
          <View style={{ marginTop: 28 }}>{children}</View>
        </View>
      </ScrollView>
    </View>
  );
}

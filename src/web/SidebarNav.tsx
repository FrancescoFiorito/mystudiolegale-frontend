import React from "react";
import { View, Text, Pressable, Image } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/src/ThemeContext";
import { useAuth } from "@/src/AuthContext";
import { FONT } from "@/src/theme";
import { coloriMenu, LARGHEZZA_MENU, LARGHEZZA_MENU_COMPATTO } from "./tokens";
import { VOCI_MENU, type VoceMenu } from "./voci";
import { useHoverRitardato } from "./useHoverRitardato";

const iniziali = (nome?: string, cognome?: string, email?: string) => {
  const base = [nome, cognome].filter(Boolean).join(" ").trim() || email || "A";
  const parti = base.split(/\s+/);
  return ((parti[0]?.[0] || "") + (parti[1]?.[0] || "")).toUpperCase() || "A";
};

// Menù laterale fisso dei bozzetti: logo, voci con badge (la scorciatoia
// "G + lettera" compare solo tenendo il mouse fermo sulla voce), profilo e studio in basso. Con compatto=true mostra solo le icone.
export default function SidebarNav({ attiva, compatto, badge, onVai }: { attiva: string | null; compatto: boolean; badge: { pratiche?: number; scadenze?: number }; onVai: (chiave: string) => void }) {
  const { t } = useTheme();
  const { user } = useAuth();
  const c = coloriMenu(t);
  const nome = [user?.nome, user?.cognome].filter(Boolean).join(" ") || user?.email || "";

  return (
    <View testID="menu-laterale" style={{ width: compatto ? LARGHEZZA_MENU_COMPATTO : LARGHEZZA_MENU, backgroundColor: c.sfondo, flexDirection: "column" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: compatto ? 17 : 16, paddingTop: 16, paddingBottom: 14 }}>
        <Image source={(t.mode as string) === "dark" ? require("@/assets/images/icon-dark.png") : require("@/assets/images/icon.png")} style={{ width: 38, height: 38, borderRadius: 9 }} />
        {!compatto ? (
          <View>
            <Text style={{ fontFamily: FONT.serif, fontSize: 16, color: "#fff", lineHeight: 18 }}>MyStudioLegale</Text>
            <Text style={{ fontSize: 10.5, color: t.gold, letterSpacing: 1.5, textTransform: "uppercase", fontWeight: "600" }}>{user?.piano === "studio" ? "Studio" : "Avvocato"}</Text>
          </View>
        ) : null}
      </View>

      <View style={{ flex: 1, paddingHorizontal: 10, paddingVertical: 8, gap: 2 }}>
        {VOCI_MENU.map((v) => (
          <React.Fragment key={v.chiave}>
            {v.separatore ? <View style={{ height: 1, backgroundColor: c.linea, marginVertical: 8, marginHorizontal: 6 }} /> : null}
            <VoceNav v={v} on={attiva === v.chiave} n={v.badge ? badge[v.badge] : undefined} compatto={compatto} onVai={onVai} />
          </React.Fragment>
        ))}
      </View>

      <Pressable testID="menu-profilo" accessibilityRole="link" accessibilityLabel="Profilo" onPress={() => onVai("profilo")} style={{ margin: 10, padding: 10, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.05)", flexDirection: "row", alignItems: "center", gap: 10, justifyContent: compatto ? "center" : "flex-start" }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: t.gold, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: t.onGold, fontWeight: "700", fontSize: 12 }}>{iniziali(user?.nome, user?.cognome, user?.email)}</Text>
        </View>
        {!compatto ? (
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: "#fff", fontSize: 12.5, fontWeight: "700" }}>{nome}</Text>
            {user?.studio ? <Text numberOfLines={1} style={{ color: c.attenuato, fontSize: 11 }}>{user.studio}</Text> : null}
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

function VoceNav({ v, on, n, compatto, onVai }: { v: VoceMenu; on: boolean; n?: number; compatto: boolean; onVai: (chiave: string) => void }) {
  const { t } = useTheme();
  const c = coloriMenu(t);
  const hover = useHoverRitardato();
  return (
    <Pressable
      testID={`menu-${v.chiave}`}
      accessibilityRole="link"
      accessibilityLabel={v.etichetta}
      accessibilityState={{ selected: on }}
      onPress={() => onVai(v.chiave)}
      onHoverIn={hover.onHoverIn}
      onHoverOut={hover.onHoverOut}
      style={({ hovered }: any) => ({ flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 9, paddingHorizontal: 11, borderRadius: 8, backgroundColor: on ? c.attivo : hovered ? "rgba(255,255,255,0.05)" : "transparent", justifyContent: compatto ? "center" : "flex-start" })}
    >
      {on ? <View style={{ position: "absolute", left: -10, top: 8, bottom: 8, width: 3, borderTopRightRadius: 3, borderBottomRightRadius: 3, backgroundColor: t.gold }} /> : null}
      <Feather name={v.icona as any} size={16} color={on ? "#fff" : c.testo} />
      {!compatto ? <Text style={{ color: on ? "#fff" : c.testo, fontWeight: on ? "600" : "500", fontSize: 13 }}>{v.etichetta}</Text> : null}
      {!compatto && hover.visibile && v.tasto ? (
        <View style={{ marginLeft: "auto", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", borderRadius: 4, paddingHorizontal: 5 }}>
          <Text style={{ color: c.attenuato, fontSize: 10.5, lineHeight: 16 }}>G {v.tasto}</Text>
        </View>
      ) : !compatto && n ? (
        <View style={{ marginLeft: "auto", backgroundColor: t.gold, borderRadius: 9, paddingHorizontal: 6, minWidth: 18, alignItems: "center" }}>
          <Text style={{ color: t.onGold, fontSize: 10.5, fontWeight: "700", lineHeight: 17 }}>{n}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

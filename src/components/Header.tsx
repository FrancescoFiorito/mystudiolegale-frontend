import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/src/ThemeContext";
import { SPACING, RADIUS, SHADOW, FONT } from "@/src/theme";
import { useIsWide } from "@/src/web/useIsWide";

type HeaderProps = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backTestID?: string;
  avatarInitials?: string;
  onAvatarPress?: () => void;
  right?: React.ReactNode;
  /** "hero" = pannello colorato brand (Dashboard, Profilo). "flat" = header standard di sezione. */
  variant?: "hero" | "flat";
};

// Header condiviso da tutte le schermate, per garantire altezze, colori e
// tipografia coerenti in tutta l'app. Due varianti: "flat" (la maggior parte
// delle schermate) e "hero" (Dashboard e Profilo, pannello colorato brand).
export default function Header({ title, subtitle, onBack, backTestID, avatarInitials, onAvatarPress, right, variant = "flat" }: HeaderProps) {
  const { t } = useTheme();
  const wide = useIsWide();
  // Layout desktop (solo web >= 1024 px): titolo, ricerca e azioni stanno nella
  // barra in alto della shell, quindi le intestazioni "senza indietro" spariscono
  // e quelle con il pulsante Indietro diventano una striscia piatta.
  if (wide && !onBack) return null;
  const hero = variant === "hero" && !wide;
  const leftAction = onBack ? (
    <Pressable testID={backTestID} onPress={onBack} accessibilityRole="button" accessibilityLabel="Indietro" style={[s.roundBtn, { backgroundColor: hero ? "rgba(255,255,255,0.18)" : t.surfaceSecondary }]}>
      <Feather name="arrow-left" size={20} color={hero ? t.onBrand : t.onSurface} />
    </Pressable>
  ) : avatarInitials ? (
    <Pressable testID="avatar-to-profile" onPress={onAvatarPress} accessibilityRole="button" accessibilityLabel="Apri il profilo" style={[s.roundBtn, { backgroundColor: "rgba(255,255,255,0.18)" }]}>
      <Text style={{ color: t.onBrand, fontWeight: "800", fontSize: 15 }}>{avatarInitials}</Text>
      <View style={[s.menuBadge, { backgroundColor: t.onBrand, borderColor: t.brand }]}>
        <Feather name="more-horizontal" size={9} color={t.brand} />
      </View>
    </Pressable>
  ) : null;

  return (
    <View
      style={[
        s.wrap,
        hero
          ? { backgroundColor: t.brand, paddingTop: SPACING.md, paddingBottom: SPACING.md, borderBottomLeftRadius: RADIUS.lg * 1.4, borderBottomRightRadius: RADIUS.lg * 1.4 }
          : { backgroundColor: t.surface, paddingTop: SPACING.sm, borderBottomLeftRadius: wide ? 0 : RADIUS.lg, borderBottomRightRadius: wide ? 0 : RADIUS.lg },
        !hero && !wide && SHADOW.card,
        wide && { borderBottomWidth: 1, borderBottomColor: t.border },
      ]}
    >
      <View style={s.row}>
        {leftAction || <View style={s.roundBtn} />}
        <View style={{ flex: 1, marginLeft: SPACING.md, justifyContent: "center" }}>
          {/* Riga sottotitolo renderizzata SOLO se c'e' davvero un sottotitolo:
              prima occupava sempre 16px anche da vuota (spazio " " invisibile),
              il che spingeva il titolo verso il basso e lo faceva apparire non
              centrato verticalmente rispetto ai pulsanti tondi ai lati. Ora,
              nelle schermate con solo il titolo (la maggior parte), il blocco
              di testo e' alto quanto la sola riga del titolo e viene centrato
              verticalmente per intero dalla riga (s.row ha alignItems:center). */}
          {subtitle ? (
            <Text style={{ color: hero ? t.onBrand : t.onSurfaceTertiary, opacity: hero ? 0.75 : 1, fontSize: 12, lineHeight: 16, height: 16 }}>{subtitle}</Text>
          ) : null}
          <Text style={{ color: hero ? t.onBrand : t.onSurface, fontSize: 19, lineHeight: 24, fontFamily: FONT.serif, includeFontPadding: false }} numberOfLines={1} accessibilityRole="header">{title}</Text>
        </View>
        {right || <View style={s.roundBtn} />}
      </View>
      {hero ? <View style={[s.goldRule, { backgroundColor: t.gold }]} /> : null}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.sm },
  row: { flexDirection: "row", alignItems: "center" },
  roundBtn: { width: 34, height: 34, borderRadius: RADIUS.pill, alignItems: "center", justifyContent: "center" },
  menuBadge: { position: "absolute", right: -2, bottom: -2, width: 16, height: 16, borderRadius: 8, alignItems: "center", justifyContent: "center", borderWidth: 1.5 },
  goldRule: { height: 2, marginTop: SPACING.sm, marginHorizontal: -SPACING.lg, opacity: 0.55 },
});

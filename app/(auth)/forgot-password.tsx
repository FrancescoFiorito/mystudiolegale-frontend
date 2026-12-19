
import React, { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTheme } from "@/src/ThemeContext";
import { api } from "@/src/api";
import { SPACING, RADIUS, SHADOW } from "@/src/theme";
import { useIsWide } from "@/src/web/useIsWide";
import AccessoDiviso from "@/src/web/AccessoDiviso";

export default function ForgotPassword() {
  const { t } = useTheme();
  const router = useRouter();
  const wide = useIsWide();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const submit = async () => {
    setErr("");
    if (!email.trim()) return setErr("Inserisci la tua email");
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email: email.trim() });
      router.push({ pathname: "/(auth)/verify-reset-code", params: { email: email.trim() } });
    } catch (e: any) {
      setErr(e.message || "Errore, riprova");
    } finally {
      setLoading(false);
    }
  };

  const corpo = (
    <>
            <Text style={[s.cardTitle, { color: t.onSurface }]}>Inserisci la tua email</Text>
            <View style={[s.inputWrap, { backgroundColor: t.surfaceSecondary, borderColor: t.border }]}>
              <Feather name="mail" size={17} color={t.onSurfaceTertiary} />
              <TextInput
                testID="forgot-email-input"
                accessibilityLabel="Email"
                style={[s.input, { color: t.onSurface }]}
                placeholder="mario.rossi@studio.it"
                placeholderTextColor={t.onSurfaceTertiary}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
            </View>
            {err ? <Text style={[s.err, { color: t.error }]} testID="forgot-error">{err}</Text> : null}
            <Pressable testID="forgot-submit-button" accessibilityRole="button" onPress={submit} disabled={loading} style={[s.btn, { backgroundColor: t.brand, opacity: loading ? 0.6 : 1, marginTop: SPACING.xl }]}>
              <Text style={[s.btnTxt, { color: t.onBrand }]}>{loading ? "Invio..." : "Invia codice"}</Text>
            </Pressable>
    </>
  );

  if (wide) return <AccessoDiviso titolo="Password dimenticata" sottotitolo="Ti mandiamo un codice via email" onIndietro={() => router.back()} >{corpo}</AccessoDiviso>;

  return (
    <SafeAreaView style={[s.wrap, { backgroundColor: t.brand }]} edges={["top"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View style={s.hero}>
            <Pressable testID="back-btn" accessibilityRole="button" accessibilityLabel="Indietro" onPress={() => router.back()} style={[s.backBtn, { backgroundColor: "rgba(255,255,255,0.18)" }]}>
              <Feather name="arrow-left" size={20} color={t.onBrand} />
            </Pressable>
            <View style={[s.logoBox, { backgroundColor: "rgba(255,255,255,0.16)" }]}>
              <Feather name="key" size={28} color={t.onBrand} />
            </View>
            <Text style={[s.title, { color: t.onBrand }]}>Password dimenticata</Text>
            <Text style={[s.subtitle, { color: t.onBrand, opacity: 0.8 }]}>Ti mandiamo un codice via email</Text>
          </View>

          <View style={[s.card, { backgroundColor: t.surface }, SHADOW.floating]}>
            {corpo}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1 },
  hero: { alignItems: "center", justifyContent: "center", paddingTop: SPACING.xl, paddingBottom: SPACING.xxxl },
  backBtn: { position: "absolute", left: SPACING.lg, top: SPACING.md, width: 38, height: 38, borderRadius: RADIUS.pill, alignItems: "center", justifyContent: "center" },
  logoBox: { width: 64, height: 64, borderRadius: RADIUS.lg, alignItems: "center", justifyContent: "center", marginBottom: SPACING.md },
  title: { fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  subtitle: { fontSize: 14, marginTop: SPACING.xs },
  card: { flex: 1, borderTopLeftRadius: RADIUS.lg * 1.4, borderTopRightRadius: RADIUS.lg * 1.4, padding: SPACING.xl, paddingTop: SPACING.xxl },
  cardTitle: { fontSize: 18, fontWeight: "800", marginBottom: SPACING.lg },
  inputWrap: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md },
  input: { flex: 1, paddingVertical: SPACING.md, fontSize: 15 },
  btn: { paddingVertical: SPACING.md + 2, borderRadius: RADIUS.md, alignItems: "center", justifyContent: "center" },
  btnTxt: { fontSize: 16, fontWeight: "700" },
  err: { marginTop: SPACING.md, fontSize: 13 },
});

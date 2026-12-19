import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { LogBox, Platform, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { useIconFonts } from "@/src/hooks/use-icon-fonts";
import { ThemeProvider, useTheme } from "@/src/ThemeContext";
import { AuthProvider, useAuth } from "@/src/AuthContext";
import LoadingScreen from "@/src/components/LoadingScreen";
import { useIsWide } from "@/src/web/useIsWide";

if (__DEV__) {
  LogBox.ignoreAllLogs(true);
}
SplashScreen.preventAutoHideAsync();

function RootNav() {
  const { user, loading } = useAuth();
  const { t } = useTheme();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === "(auth)";
    const inVerify = segments[0] === "verify-email";
    if (!user && !inAuth) router.replace("/(auth)/login");
    else if (user && !user.email_verified && !inVerify) router.replace("/verify-email");
    else if (user && user.email_verified && (inAuth || inVerify)) router.replace("/(app)/dashboard");
  }, [user, loading, segments, router]);

  if (loading) {
    return <LoadingScreen />;
  }

  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.surface } }} />;
}

// Solo web: su schermi larghi il contenuto resta centrato con una larghezza
// massima (le schermate sono pensate per il telefono). Sul nativo non fa nulla.
const LARGHEZZA_MAX_WEB = 1000;
function CornicePerWeb({ children }: { children: React.ReactNode }) {
  const { t } = useTheme();
  const wide = useIsWide();
  const segments = useSegments();
  if (Platform.OS !== "web") return <>{children}</>;
  // Layout desktop (>= 1024 px): dentro l'app (gruppo "(app)") nessuna cornice,
  // la schermata occupa tutta la finestra. Anche accesso e verifica email
  // (pagina divisa, vedi AccessoDiviso) non hanno cornice.
  const s0 = segments[0] as string | undefined;
  if (wide && (s0 === "(app)" || s0 === "(auth)" || s0 === "verify-email")) return <View style={{ flex: 1, backgroundColor: t.surface }}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: t.surfaceSecondary }}>
      <View style={{ flex: 1, width: "100%", maxWidth: LARGHEZZA_MAX_WEB, alignSelf: "center", backgroundColor: t.surface, overflow: "hidden" }}>
        {children}
      </View>
    </View>
  );
}

function ThemedStatusBar() {
  const { t } = useTheme();
  return <StatusBar style={t.mode === "dark" ? "light" : "dark"} />;
}

export default function RootLayout() {
  const [loaded, error] = useIconFonts();

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <ThemedStatusBar />
            <CornicePerWeb>
              <RootNav />
            </CornicePerWeb>
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

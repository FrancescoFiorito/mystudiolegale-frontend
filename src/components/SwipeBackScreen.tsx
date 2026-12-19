import React, { useCallback, useEffect } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSpring, runOnJS, Easing } from "react-native-reanimated";
import { SafeAreaView, SafeAreaViewProps } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTheme } from "@/src/ThemeContext";
import { useIsWide } from "@/src/web/useIsWide";
import Portale from "@/src/web/Portale";

// Avvolge una schermata con la gesture "scorri da sinistra verso destra per
// tornare indietro". A differenza di una semplice PanGestureHandler che
// scatta solo al rilascio del dito, qui la schermata segue in tempo reale
// la posizione del dito (translateX legato direttamente al gesture) e
// "svela" quello che c'e' dietro (nei Tabs di expo-router gli schermi non
// a fuoco restano montati, solo dietro in z-index: vedi
// BottomTabView.tsx), come il pop gesture nativo di iOS. Si usa esattamente
// come SafeAreaView (stessi props), quindi nei file basta sostituire il tag
// della SafeAreaView "radice" della schermata con questo componente.
//
// Di default richiama router.back(); per gli overlay a schermo intero
// gestiti con stato locale invece che con la navigazione (es. i "modali"
// di modifica profilo/cambio password), passa onDismiss per chiudere
// quell'overlay invece di navigare indietro.
//
// Quando un overlay di questo tipo si apre SOPRA un'altra SwipeBackScreen
// (es. il modale "Modifica profilo" sopra la schermata Profilo), le due
// gesture sarebbero annidate e potrebbero scattare entrambe sulla stessa
// swipe (chiusura dell'overlay + back della schermata sotto). In quel caso
// passa disabled sulla SwipeBackScreen esterna finche' l'overlay e' aperto.
//
// `finestra` (solo web, layout largo >= 1024 px): invece di coprire la
// schermata, l'overlay si apre come finestra di dialogo centrata, con sfondo
// scurito. Sul telefono e sotto i 1024 px il prop viene ignorato.
type Props = SafeAreaViewProps & { onDismiss?: () => void; disabled?: boolean; finestra?: boolean | { larghezza?: number; altezza?: number } };

const COMMIT_DISTANCE = 80;
const COMMIT_VELOCITY = 800;

export default function SwipeBackScreen({ onDismiss, disabled, finestra, ...props }: Props) {
  const router = useRouter();
  const wide = useIsWide();
  const { width, height } = useWindowDimensions();
  const translateX = useSharedValue(width);
  const dismiss = onDismiss ?? (() => router.back());

  // Entrata: scorre da destra verso sinistra all'apertura, come la
  // transizione nativa di push dello Stack. Senza questo, questi overlay
  // (usati per schermate locali come "Nuova pratica" o "Modifica profilo")
  // comparivano di colpo, mentre le vere Stack.Screen dell'app arrivano
  // sempre scorrendo da destra: risultava incoerente.
  useEffect(() => {
    translateX.value = withTiming(0, { duration: 300, easing: Easing.out(Easing.cubic) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = useCallback(() => {
    dismiss();
    // Gli overlay chiusi con onDismiss vengono smontati: riportare subito
    // translateX a 0 li rimostrava per qualche fotogramma, prima che React
    // completasse lo smontaggio (lampeggio a fine swipe). Va riportato a 0
    // solo per le schermate vere (router.back), che restano montate dietro
    // nei Tabs e devono essere al loro posto quando si torna su di esse.
    if (!onDismiss) translateX.value = 0;
  }, [dismiss, onDismiss, translateX]);

  const pan = Gesture.Pan()
    .enabled(!disabled)
    .activeOffsetX([-1000, 15])
    .failOffsetY([-20, 20])
    .onUpdate((e) => {
      translateX.value = Math.max(0, e.translationX);
    })
    .onEnd((e) => {
      const commit = e.translationX > COMMIT_DISTANCE || e.velocityX > COMMIT_VELOCITY;
      if (commit) {
        translateX.value = withTiming(width, { duration: 220 }, (finished) => {
          if (finished) runOnJS(finish)();
        });
      } else {
        // damping vicino alla soglia critica per stiffness:250 (~32): niente
        // rimbalzo quando si annulla lo swipe, solo uno scatto netto in
        // posizione (un rimbalzo qui si sommava male al riaggancio nativo
        // dello schermo sottostante, vedi detachInactiveScreens in
        // (app)/_layout.tsx).
        translateX.value = withSpring(0, { damping: 30, stiffness: 250 });
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  if (finestra && onDismiss && wide) {
    const opz = typeof finestra === "object" ? finestra : {};
    return (
      <Portale>
        <FinestraDialogo onChiudi={onDismiss} larghezza={Math.min(opz.larghezza ?? 760, width - 64)} altezza={Math.min(opz.altezza ?? 760, height - 64)} style={props.style}>
          {props.children}
        </FinestraDialogo>
      </Portale>
    );
  }

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.fill, animatedStyle, styles.shadow]}>
        <SafeAreaView {...props} style={[styles.grow, props.style]} />
      </Animated.View>
    </GestureDetector>
  );
}

// Finestra di dialogo del layout desktop: sfondo scurito (clic o Esc per chiudere)
// e riquadro centrato. `fixed` la fa coprire l'intera finestra, menu laterale compreso.
function FinestraDialogo({ onChiudi, larghezza, altezza, style, children }: { onChiudi: () => void; larghezza: number; altezza: number; style?: any; children: React.ReactNode }) {
  const { t } = useTheme();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onChiudi(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onChiudi]);
  return (
    <View testID="finestra-dialogo" style={{ position: "fixed" as any, top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, alignItems: "center", justifyContent: "center" }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Chiudi la finestra" onPress={onChiudi} style={[StyleSheet.absoluteFillObject, { backgroundColor: "rgba(11,18,32,0.55)", cursor: "default" } as any]} />
      <View style={[{ width: larghezza, maxHeight: altezza, borderRadius: 14, overflow: "hidden", backgroundColor: t.surface, borderWidth: 1, borderColor: t.border, shadowColor: "#0B1220", shadowOpacity: 0.3, shadowRadius: 40, shadowOffset: { width: 0, height: 16 } }, style]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Sempre absoluteFill (non solo flex:1): quando questo componente e' usato
  // come overlay sopra un'altra SwipeBackScreen (es. i "modali" a schermo
  // intero di profilo.tsx), deve coprire tutto lo schermo indipendentemente
  // da dove si trova nel flusso flex del genitore. Negli altri casi (radice
  // di una schermata nei Tabs) e' equivalente a flex:1, dato che il
  // contenitore della scena e' gia' esso stesso absoluteFill.
  fill: StyleSheet.absoluteFillObject,
  grow: { flex: 1 },
  shadow: {
    shadowColor: "#000",
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
});

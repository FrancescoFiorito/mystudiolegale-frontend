import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform, ActivityIndicator, TextInput, KeyboardAvoidingView } from "react-native";
import { avviso } from "@/src/utils/avviso";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useTheme } from "@/src/ThemeContext";
import { useAuth, useHasPerm } from "@/src/AuthContext";
import { api } from "@/src/api";
import { SPACING, RADIUS, SHADOW } from "@/src/theme";
import Header from "@/src/components/Header";
import SwipeBackScreen from "@/src/components/SwipeBackScreen";
import { useIsWide } from "@/src/web/useIsWide";
import { apriDocumentoRemoto } from "@/src/utils/apriDocumentoRemoto";
import {
  calendarioDispositivoConnesso,
  connettiCalendarioDispositivo,
  disconnettiCalendarioDispositivo,
  sincronizzaCalendarioDispositivo,
} from "@/src/utils/calendarioDispositivo";
import { leggiStatoPush, leggiPreferenzaPush, attivaPush, disattivaPush } from "@/src/hooks/use-push-notifications";

export default function Impostazioni() {
  const { t, mode, setMode } = useTheme();
  const { logout } = useAuth();
  const wide = useIsWide();
  const router = useRouter();
  const canManageTeam = useHasPerm("manage_team");
  const canViewAudit = useHasPerm("view_audit");
  const canGdprAdmin = useHasPerm("gdpr_admin");

  const [dispositivoConnesso, setDispositivoConnesso] = React.useState(false);
  const [statoPush, setStatoPush] = React.useState<{ ok: boolean; messaggio?: string; at: string } | null>(null);
  const [pushAbilitato, setPushAbilitato] = React.useState(true);
  const [cambiandoPush, setCambiandoPush] = React.useState(false);
  // Cancellazione account: se l'utente è l'ultimo Amministratore verranno
  // cancellati tutti i dati dello studio, e serve digitare la parola di conferma.
  const [cancellaStudio, setCancellaStudio] = React.useState<{ parola: string } | null>(null);
  const [parolaDigitata, setParolaDigitata] = React.useState("");
  const [cancellando, setCancellando] = React.useState(false);

  const loadStato = React.useCallback(async () => {
    setDispositivoConnesso(await calendarioDispositivoConnesso());
    setStatoPush(await leggiStatoPush());
    setPushAbilitato(await leggiPreferenzaPush());
  }, []);
  // useFocusEffect invece di useEffect: tornando su questa schermata lo
  // stato del calendario/notifiche va riletto (es. cambiato da un altro
  // punto dell'app, o il permesso revocato dalle Impostazioni di sistema).
  useFocusEffect(React.useCallback(() => { loadStato(); }, [loadStato]));

  // Attiva/disattiva le notifiche push direttamente dall'app, invece di
  // dover negare il permesso dalle Impostazioni di sistema per fermarle.
  // Un fallimento nella registrazione (permesso negato, credenziali push
  // mancanti sul progetto EAS, ecc.) resta visibile qui invece che nei log
  // di Xcode.
  const cambiaPush = async () => {
    setCambiandoPush(true);
    try {
      if (pushAbilitato) {
        await disattivaPush();
        setPushAbilitato(false);
        setStatoPush(null);
      } else {
        const stato = await attivaPush();
        setPushAbilitato(true);
        setStatoPush(stato);
        if (!stato.ok) avviso("Notifiche push", stato.messaggio || "Registrazione non riuscita.");
      }
    } finally {
      setCambiandoPush(false);
    }
  };

  // La freccetta a destra indica che il pulsante apre un'altra schermata
  // (navigazione, es. Team & Ruoli): va mostrata solo li', passando
  // esplicitamente navigates. Le voci che compiono direttamente un'azione
  // (export, collegamento calendario, ecc.) non ce l'hanno.
  // Il contenuto di `right` puo' contenere altri Pressable: per non annidare
  // un pulsante dentro un altro (non valido in HTML, avviso su web) e'
  // fratello del Pressable principale, non figlio.
  const Item = ({ icon, label, onPress, testID, right, navigates, disabled }: any) => (
    <View style={[s.item, { backgroundColor: t.surface, opacity: disabled ? 0.6 : 1 }, SHADOW.card]}>
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} onPress={onPress} disabled={disabled} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
        <View style={[s.itemIcon, { backgroundColor: t.brandSecondary }]}>
          <Feather name={icon} size={16} color={t.brand} />
        </View>
        <Text style={{ flex: 1, color: t.onSurface, fontSize: 14, fontWeight: "600" }}>{label}</Text>
        {navigates ? <Feather name="chevron-right" size={18} color={t.onSurfaceTertiary} /> : null}
      </Pressable>
      {right}
    </View>
  );

  // Il calendario del dispositivo non richiede alcuna configurazione
  // esterna: scrive direttamente in un calendario dedicato sul telefono,
  // tramite expo-calendar. Su iOS, se il calendario di default e' su
  // iCloud, lo segue automaticamente.
  // Al primo collegamento sincronizziamo subito le scadenze esistenti:
  // altrimenti l'utente autorizza l'accesso ma non vede nulla comparire
  // nel calendario finche' non tocca di nuovo la voce.
  const gestisciCalendarioDispositivo = async () => {
    try {
      if (!dispositivoConnesso) {
        await connettiCalendarioDispositivo();
        setDispositivoConnesso(true);
      }
      const r = await sincronizzaCalendarioDispositivo();
      avviso("Sincronizzazione completata", `${r.sincronizzate} scadenze sincronizzate${r.errori ? `, ${r.errori} errori` : ""}.`);
    } catch (e: any) {
      avviso("Calendario del dispositivo", e.message || "Operazione non riuscita. Riprova.");
    }
  };

  const infoCalendarioDispositivo = () => {
    avviso(
      "Calendario del dispositivo",
      "Solo le scadenze entro il prossimo anno vengono scritte nel calendario del tuo dispositivo, mentre saranno tutte visibili dal calendario in-app. Quelle più lontane nel tempo appariranno automaticamente man mano che si avvicinano, alla prossima sincronizzazione."
    );
  };

  const disconnettiDispositivo = async () => {
    await disconnettiCalendarioDispositivo();
    setDispositivoConnesso(false);
  };

  // Scarica un export JSON (completo dello studio o solo dati personali).
  const scaricaExport = async (percorso: string, prefissoFile: string) => {
    const nomeFile = `${prefissoFile}-${new Date().toISOString().slice(0, 10)}.json`;
    try {
      if (Platform.OS === "web") {
        // Su web non abbiamo expo-sharing: scarichiamo comunque con fetch +
        // header Authorization (mai in query string) e avviamo il download
        // del browser tramite un link temporaneo.
        const headers = await api.authHeader();
        const res = await fetch(`${api.base}/api${percorso}`, { headers: headers as HeadersInit });
        if (!res.ok) throw new Error(`Errore ${res.status}`);
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = nomeFile;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
      } else {
        await apriDocumentoRemoto(percorso, nomeFile);
      }
    } catch (e: any) {
      avviso("Errore", e.message || "Impossibile esportare i dati. Riprova.");
    }
  };
  const esportaDatiGdpr = () => scaricaExport("/gdpr/export", "export-gdpr");
  const esportaDatiPersonali = () => scaricaExport("/gdpr/export-personale", "miei-dati-personali");

  const richiediCancellazioneAccount = async () => {
    let anteprima: { cancella_studio: boolean; parola_conferma: string | null } | null = null;
    try {
      anteprima = await api.get("/gdpr/delete-account/anteprima");
    } catch (e: any) {
      avviso("Errore", e.message || "Impossibile verificare lo stato dell'account. Riprova.");
      return;
    }
    if (anteprima?.cancella_studio) {
      setParolaDigitata("");
      setCancellaStudio({ parola: anteprima.parola_conferma || "CANCELLA" });
      return;
    }
    avviso(
      "Cancella account (GDPR)",
      "Il tuo account personale verrà anonimizzato in modo irreversibile. I dati dello studio (pratiche, clienti) restano disponibili al team, perché ci sono altri amministratori. Continuare?",
      [
        { text: "Annulla", style: "cancel" },
        {
          text: "Conferma cancellazione", style: "destructive", onPress: async () => {
            try {
              await api.post("/gdpr/delete-account");
              avviso("Fatto", "Il tuo account è stato anonimizzato.");
              logout();
            } catch (e: any) {
              avviso("Errore", e.message || "Cancellazione non riuscita. Riprova.");
            }
          },
        },
      ]
    );
  };

  const confermaCancellazioneStudio = async () => {
    if (!cancellaStudio) return;
    setCancellando(true);
    try {
      await api.post("/gdpr/delete-account", { conferma: parolaDigitata.trim() });
      setCancellaStudio(null);
      avviso("Fatto", "Account e dati dello studio cancellati definitivamente.");
      logout();
    } catch (e: any) {
      avviso("Errore", e.message || "Cancellazione non riuscita. Riprova.");
    } finally {
      setCancellando(false);
    }
  };

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.surfaceSecondary }}>
      {!wide && <Header variant="hero" title="Impostazioni" onBack={() => router.back()} />}
      <ScrollView contentContainerStyle={{ padding: wide ? 26 : SPACING.lg, paddingBottom: SPACING.xxxl + 80 }}>
        {/* Web >= 1024 px: due colonne di sezioni; sul telefono i due contenitori sono trasparenti (stesso ordine di prima). */}
        <View style={wide ? { flexDirection: "row", gap: 24, alignItems: "flex-start", maxWidth: 1100 } : undefined}>
        <View style={wide ? { flex: 1, minWidth: 0 } : undefined}>
        <Text style={[s.section, { color: t.onSurfaceSecondary, marginTop: 0 }]}>STUDIO</Text>
        {canManageTeam ? (
          <Item testID="menu-team" icon="user-plus" label="Team & Ruoli" onPress={() => router.push("/(app)/team")} navigates />
        ) : null}
        <Item testID="menu-intestazione" icon="file-text" label="Intestazione documenti" onPress={() => router.push("/(app)/intestazione")} navigates />
        {canViewAudit ? <Item testID="menu-audit" icon="activity" label="Registro attività" onPress={() => router.push("/(app)/audit")} navigates /> : null}

        <Text style={[s.section, { color: t.onSurfaceSecondary }]}>CALENDARIO</Text>
        <Item
          icon="smartphone"
          label={dispositivoConnesso ? "Calendario del dispositivo · connesso" : "Collega calendario del dispositivo"}
          onPress={gestisciCalendarioDispositivo}
          right={
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <Pressable testID="info-calendario-dispositivo" accessibilityRole="button" accessibilityLabel="Informazioni sul calendario del dispositivo" onPress={infoCalendarioDispositivo} hitSlop={8}>
                <Feather name="info" size={16} color={t.onSurfaceTertiary} />
              </Pressable>
              {dispositivoConnesso ? (
                <Pressable accessibilityRole="button" onPress={disconnettiDispositivo}><Text style={{ color: t.error, fontSize: 12 }}>Scollega</Text></Pressable>
              ) : null}
            </View>
          }
        />

        <Text style={[s.section, { color: t.onSurfaceSecondary }]}>NOTIFICHE</Text>
        <Item
          icon={pushAbilitato && statoPush?.ok ? "bell" : "bell-off"}
          label={
            !pushAbilitato
              ? "Notifiche push disattivate"
              : statoPush?.ok
              ? "Notifiche push attive"
              : statoPush
              ? `Notifiche push non attive: ${statoPush.messaggio}`
              : "Notifiche push attive"
          }
          onPress={cambiaPush}
          disabled={cambiandoPush}
          right={cambiandoPush ? <ActivityIndicator size="small" color={t.brand} /> : (
            <Text style={{ color: pushAbilitato ? t.error : t.brand, fontSize: 12, fontWeight: "700" }}>{pushAbilitato ? "Disattiva" : "Attiva"}</Text>
          )}
        />

        </View>
        <View style={wide ? { flex: 1, minWidth: 0 } : undefined}>
        <Text style={[s.section, { color: t.onSurfaceSecondary, marginTop: wide ? 0 : undefined }]}>PRIVACY (GDPR)</Text>
        <Item icon="file-text" label="Informativa sulla privacy" onPress={() => WebBrowser.openBrowserAsync(`${api.base}/static/privacy.html`)} />
        {canGdprAdmin ? <Item icon="download-cloud" label="Esporta tutti i dati dello studio" onPress={esportaDatiGdpr} /> : null}
        <Item icon="download" label="Esporta i miei dati personali" onPress={esportaDatiPersonali} />
        <Item icon="user-x" label="Richiedi cancellazione account" onPress={richiediCancellazioneAccount} />

        <Text style={[s.section, { color: t.onSurfaceSecondary }]}>ASPETTO</Text>
        <View style={[s.item, { backgroundColor: t.surface }, SHADOW.card]}>
          <View style={[s.itemIcon, { backgroundColor: t.brandSecondary }]}><Feather name="moon" size={16} color={t.brand} /></View>
          <Text style={{ flex: 1, color: t.onSurface, fontSize: 14, fontWeight: "600" }}>Tema</Text>
          <View style={{ flexDirection: "row", gap: 4 }}>
            {(["light", "dark", "system"] as const).map((m) => (
              <Pressable key={m} testID={`theme-${m}`} accessibilityRole="radio" accessibilityLabel={m === "system" ? "Automatico" : m === "dark" ? "Scuro" : "Chiaro"} accessibilityState={{ checked: mode === m }} onPress={() => setMode(m)} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.pill, backgroundColor: mode === m ? t.brand : t.surfaceSecondary }}>
                <Text style={{ color: mode === m ? t.onBrand : t.onSurfaceSecondary, fontSize: 11, textTransform: "capitalize" }}>{m === "system" ? "Auto" : m === "dark" ? "Scuro" : "Chiaro"}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        </View>
        </View>
      </ScrollView>

      {cancellaStudio ? (
        <SwipeBackScreen edges={["top"]} style={{ backgroundColor: t.surface }} onDismiss={() => setCancellaStudio(null)} finestra={{ larghezza: 560, altezza: 680 }}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
            <Header variant="hero" title="Cancella account e studio" onBack={() => setCancellaStudio(null)} />
            <ScrollView contentContainerStyle={{ padding: SPACING.lg }} keyboardShouldPersistTaps="handled">
              <Text style={{ color: t.error, fontSize: 15, fontWeight: "700", marginBottom: SPACING.sm }}>Operazione irreversibile</Text>
              <Text style={{ color: t.onSurface, fontSize: 14, lineHeight: 20, marginBottom: SPACING.md }}>
                Sei l&apos;ultimo amministratore dello studio: verranno cancellati definitivamente tutti i dati dello studio (clienti, pratiche, documenti e file caricati, atti, note, scadenze, parcelle, registro attività, logo) e gli account di tutto il team. I backup scadono da soli entro 30 giorni.
              </Text>
              <Text style={{ color: t.onSurface, fontSize: 14, lineHeight: 20, marginBottom: SPACING.md }}>
                Prima di continuare ti consigliamo di esportare i dati dello studio.
              </Text>
              {canGdprAdmin ? (
                <Pressable testID="cancella-esporta-btn" accessibilityRole="button" onPress={esportaDatiGdpr} style={{ borderWidth: 1, borderColor: t.brand, padding: SPACING.md, borderRadius: RADIUS.md, alignItems: "center", marginBottom: SPACING.lg }}>
                  <Text style={{ color: t.brand, fontWeight: "700" }}>Esporta i dati dello studio</Text>
                </Pressable>
              ) : null}
              <Text style={{ color: t.onSurfaceSecondary, fontSize: 12, marginBottom: 6 }}>Per confermare scrivi {cancellaStudio.parola}</Text>
              <TextInput
                testID="cancella-conferma-input"
                accessibilityLabel="Parola di conferma"
                value={parolaDigitata}
                onChangeText={setParolaDigitata}
                autoCapitalize="characters"
                autoCorrect={false}
                placeholder={cancellaStudio.parola}
                placeholderTextColor={t.onSurfaceTertiary}
                style={{ backgroundColor: t.surfaceSecondary, color: t.onSurface, borderColor: t.border, borderWidth: 1, borderRadius: RADIUS.md, padding: SPACING.md, fontSize: 16 }}
              />
              {(() => {
                const ok = parolaDigitata.trim().toUpperCase() === cancellaStudio.parola && !cancellando;
                return (
                  <Pressable testID="cancella-studio-btn" accessibilityRole="button" accessibilityState={{ disabled: !ok }} onPress={confermaCancellazioneStudio} disabled={!ok} style={{ marginTop: SPACING.lg, backgroundColor: t.error, padding: SPACING.md, borderRadius: RADIUS.md, alignItems: "center", opacity: ok ? 1 : 0.4 }}>
                    <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>{cancellando ? "Cancellazione..." : "Cancella tutto definitivamente"}</Text>
                  </Pressable>
                );
              })()}
            </ScrollView>
          </KeyboardAvoidingView>
        </SwipeBackScreen>
      ) : null}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  section: { fontSize: 11, fontWeight: "700", letterSpacing: 0.5, marginTop: SPACING.lg, marginBottom: SPACING.sm },
  item: { flexDirection: "row", alignItems: "center", gap: SPACING.md, padding: SPACING.md, borderRadius: RADIUS.lg, marginBottom: SPACING.sm },
  itemIcon: { width: 34, height: 34, borderRadius: RADIUS.md, alignItems: "center", justifyContent: "center" },
});

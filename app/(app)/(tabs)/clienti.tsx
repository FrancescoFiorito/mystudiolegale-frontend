
import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator } from "react-native";
import { avviso } from "@/src/utils/avviso";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router";
import { useTheme } from "@/src/ThemeContext";
import { api } from "@/src/api";
import { SPACING, RADIUS, SHADOW } from "@/src/theme";
import Header from "@/src/components/Header";
import SwipeBackScreen from "@/src/components/SwipeBackScreen";
import SwipeToDelete from "@/src/components/SwipeToDelete";
import { useDebouncedValue } from "@/src/hooks/use-debounced-value";
import { nomeCliente, inizialiCliente } from "@/src/utils/cliente";
import ClientiWeb from "@/src/web/ClientiWeb";
import { useIsWide } from "@/src/web/useIsWide";

export default function Clienti() {
  const { t } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ autoNew?: string; returnTo?: string; returnScreen?: string; _t?: string }>();
  const [items, setItems] = React.useState<any[] | null>(null);
  const [q, setQ] = React.useState("");
  const debouncedQ = useDebouncedValue(q, 300);
  const [show, setShow] = React.useState(false);
  const [form, setForm] = React.useState<any>({ nome: "", cognome: "", ragione_sociale: "", tipo: "persona", codice_fiscale: "", partita_iva: "", pec: "", email: "", telefono: "" });
  const [saving, setSaving] = React.useState(false);
  const wide = useIsWide();
  const [versione, setVersione] = React.useState(0);

  const load = React.useCallback(async (signal?: AbortSignal) => {
    try {
      setItems(await api.get(`/clienti?q=${encodeURIComponent(debouncedQ)}`, { signal }));
    } catch (e: any) {
      if (e?.name === "AbortError") return;
    }
  }, [debouncedQ]);

  // La ricerca e' gia' debounced (debouncedQ sopra); qui in piu' annulliamo
  // la richiesta precedente se una piu' recente parte prima che risponda,
  // cosi' una risposta "vecchia" arrivata in ritardo non sovrascrive quella
  // giusta (race condition). useFocusEffect invece di useEffect: Clienti
  // non viene mai smontata cambiando tab, quindi al ritorno da un'altra
  // tab l'elenco andrebbe ricaricato a mano (swipe-to-refresh) senza questo.
  useFocusEffect(
    React.useCallback(() => {
      const controller = new AbortController();
      load(controller.signal);
      return () => controller.abort();
    }, [load])
  );

  // Se si arriva qui dal pulsante "Nuovo cliente" della creazione pratica
  // (vedi archivio.tsx), apre subito la modale di creazione. Clienti non
  // viene mai smontata dal cambio tab, quindi basta un ref locale (nessun
  // bisogno del meccanismo a livello di Archivio usato per l'altro caso).
  const handledAutoNewRef = React.useRef<string | undefined>(undefined);
  React.useEffect(() => {
    if (params.autoNew === "1" && params._t && handledAutoNewRef.current !== params._t) {
      handledAutoNewRef.current = params._t;
      setShow(true);
      router.setParams({ autoNew: "" });
    }
  }, [params.autoNew, params._t, router]);

  // "Nuova pratica" puo' essere aperta sia dalla Home sia da Archivio (vedi
  // dashboard.tsx e archivio.tsx): il ritorno dopo aver creato/annullato il
  // cliente deve riportare a quella stessa schermata, non sempre Archivio.
  const returnToPratica = (selectClienteId?: string) => {
    const dest = params.returnScreen === "dashboard" ? "/(app)/dashboard" : "/(app)/archivio";
    router.push({ pathname: dest, params: { tab: "pratiche", selectCliente: selectClienteId || "", reopenNew: "1", _t: String(Date.now()) } });
  };

  const create = async () => {
    if (form.tipo === "azienda") {
      if (!form.ragione_sociale.trim()) {
        avviso("Ragione sociale mancante", "Inserisci la ragione sociale del cliente.");
        return;
      }
    } else if (!form.nome.trim() || !form.cognome.trim()) {
      avviso("Dati mancanti", "Inserisci nome e cognome del cliente.");
      return;
    }
    setSaving(true);
    try {
      const nuovo = await api.post("/clienti", form);
      setShow(false); setForm({ nome: "", cognome: "", ragione_sociale: "", tipo: "persona", codice_fiscale: "", partita_iva: "", pec: "", email: "", telefono: "" });
      load();
      setVersione((v) => v + 1);
      if (params.returnTo === "pratica") {
        returnToPratica(nuovo.id);
      }
    } catch (e: any) {
      avviso("Errore", e.message || "Impossibile salvare. Riprova.");
    } finally {
      setSaving(false);
    }
  };

  // Se si era arrivati qui dalla creazione di una pratica e si annulla senza
  // salvare, si torna comunque alla pratica (che riapre la sua modale)
  // invece di lasciare l'utente sulla lista Clienti, spaesato rispetto a
  // cio' che stava facendo.
  const chiudiNuovoCliente = () => {
    setShow(false);
    if (params.returnTo === "pratica") {
      returnToPratica();
    }
  };

  const eliminaCliente = (c: any) => {
    const name = c.ragione_sociale || `${c.nome} ${c.cognome || ""}`.trim();
    avviso("Elimina cliente", `Eliminare "${name}"?`, [
      { text: "Annulla", style: "cancel" },
      {
        text: "Elimina",
        style: "destructive",
        onPress: async () => {
          await api.del(`/clienti/${c.id}`);
          load();
        },
      },
    ]);
  };

  const field = (k: string, l: string, opts: any = {}, intera = false) => (
    <View style={{ marginBottom: SPACING.sm, ...(wide ? { width: intera ? "100%" : "48.5%" } : null) }}>
      <Text style={[s.lbl, { color: t.onSurfaceSecondary }]}>{l}</Text>
      <TextInput testID={`cliente-${k}`} accessibilityLabel={l} value={form[k]} onChangeText={(v) => setForm({ ...form, [k]: v })} style={[s.input, { backgroundColor: t.surfaceSecondary, color: t.onSurface, borderColor: t.border }]} placeholderTextColor={t.onSurfaceTertiary} {...opts} />
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.surfaceSecondary }}>
      {wide ? (
        <ClientiWeb versione={versione} />
      ) : (
        <>
          <Header variant="hero" title="Clienti" />
          <View style={{ backgroundColor: t.surface, paddingTop: SPACING.sm, paddingBottom: SPACING.md, borderBottomWidth: 1, borderBottomColor: t.border, marginTop: SPACING.xs }}>
            <View style={[s.searchBox, { backgroundColor: t.surfaceSecondary }]}>
              <Feather name="search" size={16} color={t.onSurfaceTertiary} />
              <TextInput testID="clienti-search" accessibilityLabel="Cerca cliente" value={q} onChangeText={setQ} placeholder="Cerca cliente..." placeholderTextColor={t.onSurfaceTertiary} style={{ flex: 1, color: t.onSurface, fontSize: 14 }} />
            </View>
          </View>
          <ScrollView contentContainerStyle={{ padding: SPACING.lg }}>
            {!items ? <ActivityIndicator color={t.brand} /> : items.length === 0 ? (
              <View style={{ alignItems: "center", paddingVertical: SPACING.xxl }}>
                <Feather name="users" size={40} color={t.onSurfaceTertiary} />
                <Text style={{ color: t.onSurfaceTertiary, marginTop: SPACING.sm }}>Nessun cliente</Text>
              </View>
            ) : items.map((c) => {
              const name = nomeCliente(c);
              const initials = inizialiCliente(c);
              return (
                <SwipeToDelete key={c.id} testID={`cliente-${c.id}`} onDelete={() => eliminaCliente(c)}>
                  <Pressable testID={`cliente-${c.id}`} accessibilityRole="button" onPress={() => router.push({ pathname: "/(app)/cliente/[id]", params: { id: c.id } })} style={[s.row, { backgroundColor: t.surface }, SHADOW.card]}>
                    <View style={{ width: 44, height: 44, borderRadius: RADIUS.pill, backgroundColor: t.brandTertiary, alignItems: "center", justifyContent: "center" }}>
                      <Text style={{ color: t.brand, fontWeight: "700" }}>{initials}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: t.onSurface, fontWeight: "700" }}>{name}</Text>
                    </View>
                    <Feather name="chevron-right" size={18} color={t.onSurfaceTertiary} />
                  </Pressable>
                </SwipeToDelete>
              );
            })}
          </ScrollView>

          <Pressable testID="new-cliente-fab" accessibilityRole="button" accessibilityLabel="Nuovo cliente" onPress={() => setShow(true)} style={[s.fab, { backgroundColor: t.brand }, SHADOW.floating]}>
            <Feather name="plus" size={22} color={t.onBrand} />
          </Pressable>

        </>
      )}

      {show ? (
        <SwipeBackScreen edges={["top"]} style={{ backgroundColor: t.surface }} onDismiss={chiudiNuovoCliente} finestra={{ larghezza: 720, altezza: 680 }}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
            <Header variant="hero" title="Nuovo Cliente" onBack={chiudiNuovoCliente} />
            <ScrollView contentContainerStyle={{ padding: SPACING.lg }}>
              <View style={{ flexDirection: "row", gap: 8, marginBottom: SPACING.md }}>
                {["persona", "azienda"].map((tp) => (
                  <Pressable key={tp} accessibilityRole="radio" accessibilityLabel={tp} accessibilityState={{ checked: form.tipo === tp }} onPress={() => setForm({ ...form, tipo: tp })} style={{ flex: 1, padding: 10, borderRadius: RADIUS.md, backgroundColor: form.tipo === tp ? t.brand : t.surfaceSecondary, alignItems: "center", borderWidth: 1, borderColor: t.border }}>
                    <Text style={{ color: form.tipo === tp ? t.onBrand : t.onSurfaceSecondary, textTransform: "capitalize", fontWeight: "600" }}>{tp}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={wide ? { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" } : undefined}>
              {form.tipo === "persona" ? (<>{field("nome", "Nome*")}{field("cognome", "Cognome*")}{field("codice_fiscale", "Codice Fiscale", {}, true)}</>) : (<>{field("ragione_sociale", "Ragione Sociale*", {}, true)}{field("partita_iva", "Partita IVA")}{field("codice_fiscale", "Codice Fiscale")}</>)}
              {field("email", "Email", { autoCapitalize: "none", keyboardType: "email-address" })}
              {field("telefono", "Telefono", { keyboardType: "phone-pad" })}
              {field("pec", "PEC", { autoCapitalize: "none" })}
              </View>
              <Pressable testID="submit-cliente" accessibilityRole="button" onPress={create} disabled={saving} style={{ marginTop: SPACING.md, backgroundColor: t.brand, padding: SPACING.md, borderRadius: RADIUS.md, alignItems: "center", opacity: saving ? 0.6 : 1 }}>
                <Text style={{ color: t.onBrand, fontWeight: "700" }}>{saving ? "Salvataggio..." : "Salva cliente"}</Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </SwipeBackScreen>
      ) : null}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  roundBtn: { width: 38, height: 38, borderRadius: RADIUS.pill, alignItems: "center", justifyContent: "center" },
  searchBox: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: SPACING.lg, paddingHorizontal: SPACING.md, paddingVertical: 10, borderRadius: RADIUS.md },
  row: { flexDirection: "row", gap: SPACING.md, alignItems: "center", padding: SPACING.md, borderRadius: RADIUS.lg, marginBottom: SPACING.sm },
  lbl: { fontSize: 11, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.md, fontSize: 14 },
  fab: { position: "absolute", right: SPACING.lg, bottom: 104, width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", zIndex: 50, elevation: 12 },
});

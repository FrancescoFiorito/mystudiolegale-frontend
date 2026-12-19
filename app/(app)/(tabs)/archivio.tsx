import React from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { avviso } from "@/src/utils/avviso";
import { aggiungiFile } from "@/src/utils/fileForm";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams, useNavigation, useFocusEffect } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { useTheme } from "@/src/ThemeContext";
import { api } from "@/src/api";
import { SPACING, RADIUS, SHADOW } from "@/src/theme";
import Header from "@/src/components/Header";
import SwipeBackScreen from "@/src/components/SwipeBackScreen";
import NuovaPraticaForm from "@/src/components/NuovaPraticaForm";
import { isoToDataIt } from "@/src/utils/formatoItaliano";
import SwipeToDelete from "@/src/components/SwipeToDelete";
import { scegliAperturaDocumento } from "@/src/utils/apriDocumentoRemoto";
import { useApriAtto } from "@/src/utils/apriAtto";
import { useDebouncedValue } from "@/src/hooks/use-debounced-value";
import PraticheWeb from "@/src/web/PraticheWeb";
import { useIsWide } from "@/src/web/useIsWide";

const STATI = ["Tutte", "Aperta", "Chiusa", "Archiviata"];

function iconForDoc(tipo: string) {
  if (!tipo) return "file";
  if (tipo.includes("pdf")) return "file-text";
  if (tipo.includes("image")) return "image";
  if (tipo.includes("word") || tipo.includes("doc")) return "file-text";
  if (tipo.includes("zip")) return "archive";
  return "file";
}

function formatSize(bytes: number) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Archivio: pratiche e documenti riuniti in un'unica schermata, divisa in
// due sezioni selezionabili con un interruttore in alto.
export default function Archivio() {
  const { t } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string; stato?: string; selectCliente?: string; reopenNew?: string; _t?: string }>();
  const wide = useIsWide();
  const [tab, setTab] = React.useState<"pratiche" | "documenti" | "parcelle" | "atti">(params.tab === "documenti" ? "documenti" : params.tab === "parcelle" ? "parcelle" : params.tab === "atti" ? "atti" : "pratiche");

  // La schermata resta montata quando si cambia tab (e' una delle 3 tab
  // principali): se si arriva qui di nuovo con parametri diversi (es. dalle
  // card della Home), bisogna aggiornare la sezione attiva anche se il
  // componente non viene ricreato da zero. Si include anche params._t
  // (un valore che cambia ad ogni click, anche se tab/stato sono identici
  // all'ultima volta) cosi' l'effetto si riattiva sempre su un vero rientro
  // dalla Home, anche se nel frattempo si era cambiata sezione a mano.
  React.useEffect(() => {
    if (params.tab === "documenti") setTab("documenti");
    else if (params.tab === "parcelle") setTab("parcelle");
    else if (params.tab === "atti") setTab("atti");
    else if (params.tab === "pratiche") setTab("pratiche");
  }, [params.tab, params._t]);

  // Ritorno dalla schermata Clienti dopo aver creato un nuovo cliente mentre
  // si stava compilando una pratica (vedi "Nuovo cliente" in SezionePratiche):
  // stesso schema del fix sopra, gestito qui in Archivio perche' non si
  // smonta mai. Riapre la modale "Nuova pratica" e seleziona il cliente
  // appena creato, senza perdere gli altri campi gia' compilati (il form di
  // SezionePratiche resta vivo perche' l'intera schermata Archivio non viene
  // mai smontata passando dalla tab Clienti).
  const [pendingCliente, setPendingCliente] = React.useState<{ id: string; key: string } | undefined>(undefined);
  const handledSelectRef = React.useRef<string | undefined>(undefined);
  React.useEffect(() => {
    if (params.reopenNew === "1" && params._t && handledSelectRef.current !== params._t) {
      handledSelectRef.current = params._t;
      setPendingCliente({ id: params.selectCliente || "", key: params._t });
      router.setParams({ reopenNew: "", selectCliente: "" });
    }
  }, [params.reopenNew, params.selectCliente, params._t, router]);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.surfaceSecondary }}>
      <Header variant="hero" title="Archivio" />
      {!(wide && tab === "pratiche") && (
        <View style={{ flexDirection: "row", backgroundColor: t.surface, padding: SPACING.md, gap: 8, borderBottomWidth: 1, borderBottomColor: t.border, marginTop: SPACING.xs }}>
          {!wide && (
            <Pressable testID="archivio-tab-pratiche" accessibilityRole="tab" accessibilityState={{ selected: tab === "pratiche" }} onPress={() => setTab("pratiche")} style={{ flex: 1, paddingVertical: 10, borderRadius: RADIUS.pill, alignItems: "center", backgroundColor: tab === "pratiche" ? t.brand : t.surfaceSecondary }}>
              <Text style={{ color: tab === "pratiche" ? t.onBrand : t.onSurfaceSecondary, fontWeight: "700", fontSize: 13 }}>Pratiche</Text>
            </Pressable>
          )}
          <Pressable testID="archivio-tab-documenti" accessibilityRole="tab" accessibilityState={{ selected: tab === "documenti" }} onPress={() => setTab("documenti")} style={{ flex: 1, paddingVertical: 10, borderRadius: RADIUS.pill, alignItems: "center", backgroundColor: tab === "documenti" ? t.brand : t.surfaceSecondary }}>
            <Text style={{ color: tab === "documenti" ? t.onBrand : t.onSurfaceSecondary, fontWeight: "700", fontSize: 13 }}>Documenti</Text>
          </Pressable>
          <Pressable testID="archivio-tab-parcelle" accessibilityRole="tab" accessibilityState={{ selected: tab === "parcelle" }} onPress={() => setTab("parcelle")} style={{ flex: 1, paddingVertical: 10, borderRadius: RADIUS.pill, alignItems: "center", backgroundColor: tab === "parcelle" ? t.brand : t.surfaceSecondary }}>
            <Text style={{ color: tab === "parcelle" ? t.onBrand : t.onSurfaceSecondary, fontWeight: "700", fontSize: 13 }}>Parcelle</Text>
          </Pressable>
          <Pressable testID="archivio-tab-atti" accessibilityRole="tab" accessibilityState={{ selected: tab === "atti" }} onPress={() => setTab("atti")} style={{ flex: 1, paddingVertical: 10, borderRadius: RADIUS.pill, alignItems: "center", backgroundColor: tab === "atti" ? t.brand : t.surfaceSecondary }}>
            <Text style={{ color: tab === "atti" ? t.onBrand : t.onSurfaceSecondary, fontWeight: "700", fontSize: 13 }}>Atti</Text>
          </Pressable>
        </View>
      )}
      {tab === "pratiche" && wide ? (
        <PraticheWeb statoIniziale={params.stato} />
      ) : tab === "pratiche" ? (
        <SezionePratiche
          statoIniziale={params.stato}
          navKey={params._t}
          pendingCliente={pendingCliente}
          onPendingClienteHandled={() => setPendingCliente(undefined)}
        />
      ) : tab === "documenti" ? (
        <SezioneDocumenti />
      ) : tab === "parcelle" ? (
        <SezioneParcelle />
      ) : (
        <SezioneAtti />
      )}
    </SafeAreaView>
  );
}

function SezionePratiche({
  statoIniziale, navKey, pendingCliente, onPendingClienteHandled,
}: {
  statoIniziale?: string; navKey?: string;
  pendingCliente?: { id: string; key: string }; onPendingClienteHandled?: () => void;
}) {
  const { t } = useTheme();
  const router = useRouter();
  const navigation = useNavigation();
  const [items, setItems] = React.useState<any[] | null>(null);
  const [q, setQ] = React.useState("");
  const debouncedQ = useDebouncedValue(q, 300);
  const [stato, setStato] = React.useState(statoIniziale && STATI.includes(statoIniziale) ? statoIniziale : "Tutte");

  React.useEffect(() => {
    if (statoIniziale && STATI.includes(statoIniziale)) setStato(statoIniziale);
  }, [statoIniziale, navKey]);
  const [showNew, setShowNew] = React.useState(false);

  // Mentre la modale "Nuova pratica" e' aperta, disattiva lo swipe fra le
  // tab: ha un proprio gesto di swipe per chiudersi (SwipeBackScreen) che
  // altrimenti si scontrerebbe con quello del pager (stesso schema usato in
  // profilo.tsx per gli overlay locali).
  React.useEffect(() => {
    navigation.setOptions({ swipeEnabled: !showNew });
  }, [showNew, navigation]);
  const [clienti, setClienti] = React.useState<any[]>([]);
  const [clienteQ, setClienteQ] = React.useState("");
  const [form, setForm] = React.useState<any>({ oggetto: "", controparte: "", tribunale: "", tipo_procedimento: "Civile", priorita: "media", cliente_id: null, valore_causa: "" });
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async (signal?: AbortSignal) => {
    const s = stato === "Tutte" ? "" : stato;
    try {
      setItems(await api.get(`/pratiche?q=${encodeURIComponent(debouncedQ)}&stato=${encodeURIComponent(s)}`, { signal }));
    } catch (e: any) {
      if (e?.name === "AbortError") return;
    }
  }, [debouncedQ, stato]);

  // Annulla la richiesta precedente se q o stato cambiano prima che risponda,
  // cosi' una risposta "vecchia" in ritardo non sovrascrive quella giusta.
  // useFocusEffect invece di useEffect: Archivio non viene mai smontata
  // cambiando tab, quindi al ritorno da un'altra tab l'elenco andrebbe
  // ricaricato a mano (swipe-to-refresh) senza questo.
  useFocusEffect(
    React.useCallback(() => {
      const controller = new AbortController();
      load(controller.signal);
      return () => controller.abort();
    }, [load])
  );
  const loadClienti = React.useCallback(() => { api.get("/clienti").then(setClienti).catch(() => {}); }, []);
  useFocusEffect(React.useCallback(() => { loadClienti(); }, [loadClienti]));

  // Ritorno dalla creazione di un cliente fatta "al volo" dalla schermata
  // Clienti (vedi il pulsante "Nuovo cliente" piu' sotto): riapre la modale
  // e seleziona il cliente appena creato. Ricarica anche l'elenco clienti
  // (creato altrove) cosi' compare subito se si deseleziona e si ricerca.
  // Il callback del genitore cambia a ogni render: lo teniamo in un ref per
  // non rieseguire l'effetto quando cambia solo lui.
  const onPendingClienteHandledRef = React.useRef(onPendingClienteHandled);
  onPendingClienteHandledRef.current = onPendingClienteHandled;
  React.useEffect(() => {
    if (pendingCliente) {
      loadClienti();
      if (pendingCliente.id) setForm((f: any) => ({ ...f, cliente_id: pendingCliente.id }));
      setShowNew(true);
      onPendingClienteHandledRef.current?.();
    }
  }, [pendingCliente, loadClienti]);

  const create = async () => {
    if (!form.oggetto) return;
    setSaving(true);
    try {
      await api.post("/pratiche", { ...form, valore_causa: Number(form.valore_causa) || 0 });
      setShowNew(false);
      setForm({ oggetto: "", controparte: "", tribunale: "", tipo_procedimento: "Civile", priorita: "media", cliente_id: null, valore_causa: "" });
      setClienteQ("");
      load();
    } catch (e: any) {
      avviso("Errore", e.message || "Impossibile salvare. Riprova.");
    } finally {
      setSaving(false);
    }
  };

  const chiudiNuovaPratica = () => {
    setShowNew(false);
    setClienteQ("");
  };

  const vaiNuovoCliente = () => {
    // Chiude la modale "Nuova pratica" prima di navigare via (evita di avere
    // due schermate fullscreen sovrapposte) e passa alla vera schermata di
    // creazione cliente in Clienti, cosi' le due sezioni condividono un
    // unico form invece di duplicarlo qui. Al salvataggio, Clienti torna
    // qui e riapre la modale con il cliente selezionato (vedi pendingCliente
    // sopra).
    setShowNew(false);
    router.push({ pathname: "/(app)/clienti", params: { autoNew: "1", returnTo: "pratica", _t: String(Date.now()) } });
  };

  const statoColor = (st: string) => st === "Aperta" ? t.success : st === "Chiusa" ? t.error : t.onSurfaceTertiary;

  const eliminaPratica = (p: any) => {
    avviso("Elimina pratica", `Eliminare "${p.oggetto}"?`, [
      { text: "Annulla", style: "cancel" },
      { text: "Elimina", style: "destructive", onPress: async () => { await api.del(`/pratiche/${p.id}`); load(); } },
    ]);
  };

  return (
    <>
      <View style={{ backgroundColor: t.surface, paddingTop: SPACING.md, paddingBottom: SPACING.sm, borderBottomWidth: 1, borderBottomColor: t.border }}>
        <View style={[s.searchBox, { backgroundColor: t.surfaceSecondary }]}>
          <Feather name="search" size={16} color={t.onSurfaceTertiary} />
          <TextInput testID="pratiche-search" accessibilityLabel="Cerca pratica" value={q} onChangeText={setQ} placeholder="Cerca pratica..." placeholderTextColor={t.onSurfaceTertiary} style={{ flex: 1, color: t.onSurface, fontSize: 14 }} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 48 }} contentContainerStyle={{ paddingHorizontal: SPACING.lg, gap: 8, alignItems: "center", height: 48 }}>
          {STATI.map((st) => (
            <Pressable key={st} testID={`filter-${st}`} accessibilityRole="radio" accessibilityLabel={st} accessibilityState={{ checked: st === stato }} onPress={() => setStato(st)} style={{ flexShrink: 0, height: 34, paddingHorizontal: 14, borderRadius: RADIUS.pill, backgroundColor: st === stato ? t.brand : t.surfaceSecondary, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: st === stato ? t.onBrand : t.onSurfaceSecondary, fontSize: 12, fontWeight: "600" }}>{st}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACING.lg, paddingBottom: SPACING.xxxl + 80 }}>
        {!items ? <ActivityIndicator color={t.brand} /> :
          items.length === 0 ? (
            <View style={s.emptyBox}>
              <Feather name="folder" size={40} color={t.onSurfaceTertiary} />
              <Text style={{ color: t.onSurfaceTertiary, marginTop: SPACING.sm }}>Nessuna pratica</Text>
            </View>
          ) : items.map((p) => (
            <SwipeToDelete key={p.id} testID={`pratica-${p.id}`} onDelete={() => eliminaPratica(p)}>
              <Pressable testID={`pratica-${p.id}`} accessibilityRole="button" accessibilityLabel={p.oggetto} onPress={() => router.push({ pathname: "/(app)/pratica/[id]", params: { id: p.id } })} style={[s.card, { backgroundColor: t.surface, alignItems: "flex-start" }, SHADOW.card]}>
                <View style={[s.cardIcon, { backgroundColor: t.brandSecondary }]}><Feather name="folder" size={18} color={t.brand} /></View>
                <View style={{ flex: 1 }}>
                  <View style={[s.cardHead, { justifyContent: "space-between" }]}>
                    <Text style={{ color: t.onSurface, fontSize: 15, fontWeight: "700", flex: 1 }} numberOfLines={1}>{p.oggetto}</Text>
                    <View style={{ backgroundColor: statoColor(p.stato) + "22", paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.pill, marginLeft: 8 }}>
                      <Text style={{ color: statoColor(p.stato), fontSize: 11, fontWeight: "700" }}>{p.stato}</Text>
                    </View>
                  </View>
                  {p.cliente ? <Text style={{ color: t.onSurfaceSecondary, fontSize: 13, marginTop: 4 }} numberOfLines={1}>👤 {p.cliente.ragione_sociale || `${p.cliente.nome} ${p.cliente.cognome || ""}`}</Text> : null}
                  {p.controparte ? <Text style={{ color: t.onSurfaceTertiary, fontSize: 12, marginTop: 2 }} numberOfLines={1}>vs {p.controparte}</Text> : null}
                  {p.tribunale ? <Text style={{ color: t.onSurfaceTertiary, fontSize: 12, marginTop: 2 }} numberOfLines={1}>{p.tribunale}</Text> : null}
                  {p.created_at ? <Text style={{ color: t.onSurfaceTertiary, fontSize: 11, marginTop: 4, fontVariant: ["tabular-nums"] }}>Aperta il {p.created_at.slice(0, 10).split("-").reverse().join("/")}</Text> : null}
                </View>
                <Feather name="chevron-right" size={18} color={t.onSurfaceTertiary} style={{ marginTop: 8 }} />
              </Pressable>
            </SwipeToDelete>
          ))}
      </ScrollView>

      <Pressable testID="new-pratica-fab" accessibilityRole="button" accessibilityLabel="Nuova pratica" onPress={() => setShowNew(true)} style={[s.fab, { backgroundColor: t.brand }, SHADOW.floating]}>
        <Feather name="plus" size={22} color={t.onBrand} />
      </Pressable>

      {showNew ? (
        <SwipeBackScreen edges={["top"]} style={{ backgroundColor: t.surface }} onDismiss={chiudiNuovaPratica} finestra={{ larghezza: 720, altezza: 760 }}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
            <Header variant="hero" title="Nuova Pratica" onBack={chiudiNuovaPratica} backTestID="close-new-pratica" />
            <NuovaPraticaForm
              form={form}
              setForm={setForm}
              clienti={clienti}
              clienteQ={clienteQ}
              setClienteQ={setClienteQ}
              saving={saving}
              onSubmit={create}
              onNuovoCliente={vaiNuovoCliente}
            />
          </KeyboardAvoidingView>
        </SwipeBackScreen>
      ) : null}
    </>
  );
}

function SezioneDocumenti() {
  const { t } = useTheme();
  const [cartelle, setCartelle] = React.useState<any[]>([]);
  const [documenti, setDocumenti] = React.useState<any[]>([]);
  const [cartellaCorrente, setCartellaCorrente] = React.useState<string | null>(null);
  const [q, setQ] = React.useState("");
  const debouncedQ = useDebouncedValue(q, 300);
  const [uploading, setUploading] = React.useState(false);

  const load = React.useCallback(async (signal?: AbortSignal) => {
    try {
      const [c, d] = await Promise.all([
        api.get("/cartelle", { signal }),
        api.get(`/documenti${debouncedQ ? `?q=${encodeURIComponent(debouncedQ)}` : ""}`, { signal }),
      ]);
      setCartelle(c);
      setDocumenti(d);
    } catch (e: any) {
      if (e?.name === "AbortError") return;
    }
  }, [debouncedQ]);

  // Annulla la richiesta precedente se la ricerca cambia prima che risponda,
  // cosi' una risposta "vecchia" in ritardo non sovrascrive quella giusta.
  // useFocusEffect invece di useEffect: vedi il commento nello stesso punto
  // di SezionePratiche piu' sopra.
  useFocusEffect(
    React.useCallback(() => {
      const controller = new AbortController();
      load(controller.signal);
      return () => controller.abort();
    }, [load])
  );

  const cartelleVisibili = cartelle.filter((c) => (c.parent_id || null) === cartellaCorrente);
  const documentiVisibili = q ? documenti : documenti.filter((d) => (d.cartella_id || null) === cartellaCorrente);

  const caricaFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true, multiple: false });
      if (res.canceled || !res.assets?.[0]) return;
      const file = res.assets[0];
      setUploading(true);
      const form = new FormData();
      await aggiungiFile(form, "file", file);
      if (cartellaCorrente) form.append("cartella_id", cartellaCorrente);
      await api.upload("/documenti/upload", form);
      load();
    } catch (e: any) {
      avviso("Errore upload", e.message || "Impossibile caricare il file");
    } finally {
      setUploading(false);
    }
  };

  const apriDocumento = (doc: any) => {
    scegliAperturaDocumento(`/documenti/${doc.id}/download`, `/documenti/${doc.id}/view-link`, doc.nome || "documento");
  };

  const eliminaDocumento = async (doc: any) => {
    avviso("Elimina documento", `Eliminare "${doc.nome}"?`, [
      { text: "Annulla", style: "cancel" },
      { text: "Elimina", style: "destructive", onPress: async () => { await api.del(`/documenti/${doc.id}`); load(); } },
    ]);
  };

  return (
    <>
      <View style={{ backgroundColor: t.surface, paddingBottom: SPACING.md, borderBottomWidth: 1, borderBottomColor: t.border }}>
        <View style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm }}>
          <View style={[s.searchBox, { backgroundColor: t.surfaceSecondary }]}>
            <Feather name="search" size={16} color={t.onSurfaceTertiary} />
            <TextInput testID="doc-search" accessibilityLabel="Cerca documenti" placeholder="Cerca documenti..." placeholderTextColor={t.onSurfaceTertiary} value={q} onChangeText={setQ} style={{ flex: 1, marginLeft: 8, color: t.onSurface }} />
          </View>
          {!q && cartellaCorrente ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Torna alla cartella principale" onPress={() => setCartellaCorrente(null)} style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: SPACING.sm }}>
              <Feather name="arrow-left" size={14} color={t.brand} />
              <Text style={{ color: t.brand, fontSize: 13, fontWeight: "600" }}>Cartella principale</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACING.lg, paddingBottom: SPACING.xxxl + 80 }}>
        {!q && cartelleVisibili.map((c) => (
          <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={c.nome} onPress={() => setCartellaCorrente(c.id)} style={[s.row, { backgroundColor: t.surface }, SHADOW.card]}>
            <View style={[s.rowIcon, { backgroundColor: t.brandSecondary }]}><Feather name="folder" size={18} color={t.brand} /></View>
            <Text style={{ flex: 1, color: t.onSurface, fontWeight: "700" }}>{c.nome}</Text>
            <Feather name="chevron-right" size={18} color={t.onSurfaceTertiary} />
          </Pressable>
        ))}
        {documentiVisibili.length === 0 && cartelleVisibili.length === 0 ? (
          <Text style={{ color: t.onSurfaceTertiary, fontStyle: "italic", marginTop: SPACING.lg, textAlign: "center" }}>Nessun documento</Text>
        ) : null}
        {documentiVisibili.map((d) => (
          <SwipeToDelete key={d.id} testID={`doc-${d.id}`} onDelete={() => eliminaDocumento(d)}>
            <Pressable accessibilityRole="button" onPress={() => apriDocumento(d)} style={[s.row, { backgroundColor: t.surface }, SHADOW.card]}>
              <View style={[s.rowIcon, { backgroundColor: t.surfaceTertiary }]}><Feather name={iconForDoc(d.tipo) as any} size={18} color={t.onSurfaceSecondary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.onSurface, fontWeight: "600" }} numberOfLines={1}>{d.nome}</Text>
                <Text style={{ color: t.onSurfaceTertiary, fontSize: 11, marginTop: 2 }}>{formatSize(d.dimensione)} · {isoToDataIt(d.created_at?.slice(0, 10))}</Text>
              </View>
            </Pressable>
          </SwipeToDelete>
        ))}
      </ScrollView>

      <Pressable testID="doc-upload-fab" accessibilityRole="button" accessibilityLabel="Carica documento" onPress={caricaFile} disabled={uploading} style={[s.fab, { backgroundColor: t.brand }, SHADOW.floating]}>
        {uploading ? <ActivityIndicator color={t.onBrand} /> : <Feather name="upload" size={22} color={t.onBrand} />}
      </Pressable>
    </>
  );
}

function SezioneParcelle() {
  const { t } = useTheme();
  const router = useRouter();
  const [items, setItems] = React.useState<any[] | null>(null);

  const load = React.useCallback(async () => setItems(await api.get("/parcelle")), []);
  useFocusEffect(React.useCallback(() => { load(); }, [load]));

  const openPdf = (p: any) => {
    scegliAperturaDocumento(`/parcelle/${p.id}/pdf`, `/parcelle/${p.id}/pdf/view-link`, `${p.numero || "parcella"}.pdf`);
  };

  // Emettere una parcella la rende definitiva (data di emissione fissata) e
  // produce subito il PDF, invece di essere due azioni separate: prima non
  // esisteva alcun pulsante per farlo, restava per sempre "BOZZA".
  const emettiParcella = async (p: any) => {
    try {
      await api.patch(`/parcelle/${p.id}/emit`);
      await load();
      openPdf(p);
    } catch (e: any) {
      avviso("Errore", e.message || "Impossibile emettere la parcella. Riprova.");
    }
  };

  // Modificabile in qualsiasi momento, anche dopo l'emissione.
  const modificaParcella = (p: any) => {
    router.push({ pathname: "/(app)/calcolatori", params: { tab: "parcelle", editId: p.id, _t: String(Date.now()) } });
  };

  const eliminaParcella = (p: any) => {
    avviso("Elimina parcella", `Eliminare "${p.titolo || "questa parcella"}"?`, [
      { text: "Annulla", style: "cancel" },
      { text: "Elimina", style: "destructive", onPress: async () => { await api.del(`/parcelle/${p.id}`); load(); } },
    ]);
  };

  return (
    <>
    <ScrollView contentContainerStyle={{ padding: SPACING.lg, paddingBottom: SPACING.xxxl + 80 }}>
      {!items ? <ActivityIndicator color={t.brand} /> : items.length === 0 ? (
        <View style={s.emptyBox}>
          <Feather name="archive" size={40} color={t.onSurfaceTertiary} />
          <Text style={{ color: t.onSurfaceTertiary, marginTop: SPACING.sm }}>Nessuna parcella</Text>
        </View>
      ) : items.map((p) => (
        <SwipeToDelete key={p.id} testID={`parcella-${p.id}`} onDelete={() => eliminaParcella(p)}>
          <View testID={`parcella-${p.id}`} style={[s.card, { backgroundColor: t.surface }, SHADOW.card, { alignItems: "flex-start", flexDirection: "column" }]}>
            <View style={{ flexDirection: "row", justifyContent: "flex-end", width: "100%" }}>
              <View style={{ backgroundColor: (p.emessa ? t.success : t.warning) + "22", paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.pill }}>
                <Text style={{ color: p.emessa ? t.success : t.warning, fontSize: 10, fontWeight: "700" }}>{p.emessa ? "EMESSA" : "BOZZA"}</Text>
              </View>
            </View>
            {p.titolo ? <Text style={{ color: t.onSurface, fontSize: 14, fontWeight: "700", marginTop: 6 }} numberOfLines={1}>{p.titolo}</Text> : null}
            <Text style={{ color: t.onSurface, fontSize: 20, fontWeight: "800", marginTop: p.titolo ? 2 : 6, fontVariant: ["tabular-nums"] }}>€ {p.calcolo?.totale?.toFixed(2) || "0.00"}</Text>
            {p.cliente ? <Text style={{ color: t.onSurfaceSecondary, marginTop: 2 }}>{p.cliente.ragione_sociale || `${p.cliente.nome} ${p.cliente.cognome || ""}`}</Text> : null}
            <View style={{ flexDirection: "row", gap: 8, width: "100%", marginTop: SPACING.md }}>
              {p.emessa ? (
                <Pressable testID={`pdf-${p.id}`} accessibilityRole="button" onPress={() => openPdf(p)} style={{ flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", padding: 10, borderRadius: RADIUS.md, backgroundColor: t.brand }}>
                  <Feather name="download" size={14} color={t.onBrand} />
                  <Text style={{ color: t.onBrand, fontWeight: "700", fontSize: 12 }}>PDF</Text>
                </Pressable>
              ) : (
                <Pressable testID={`emetti-${p.id}`} accessibilityRole="button" onPress={() => emettiParcella(p)} style={{ flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", padding: 10, borderRadius: RADIUS.md, backgroundColor: t.brand }}>
                  <Feather name="check-circle" size={14} color={t.onBrand} />
                  <Text style={{ color: t.onBrand, fontWeight: "700", fontSize: 12 }}>Emetti</Text>
                </Pressable>
              )}
              <Pressable testID={`modifica-${p.id}`} accessibilityRole="button" onPress={() => modificaParcella(p)} style={{ flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", padding: 10, borderRadius: RADIUS.md, backgroundColor: t.surfaceSecondary, borderWidth: 1, borderColor: t.border }}>
                <Feather name="edit-2" size={14} color={t.onSurface} />
                <Text style={{ color: t.onSurface, fontWeight: "700", fontSize: 12 }}>Modifica</Text>
              </Pressable>
            </View>
          </View>
        </SwipeToDelete>
      ))}
    </ScrollView>

      <Pressable
        testID="calcolatori-fab"
        accessibilityRole="button"
        accessibilityLabel="Apri i calcolatori"
        onPress={() => router.push({ pathname: "/(app)/calcolatori", params: { _t: String(Date.now()) } })}
        style={[s.fab, { backgroundColor: t.brand }, SHADOW.floating]}
      >
        <Feather name="plus" size={22} color={t.onBrand} />
      </Pressable>
    </>
  );
}

function SezioneAtti() {
  const { t } = useTheme();
  const router = useRouter();
  const [items, setItems] = React.useState<any[] | null>(null);

  const load = React.useCallback(async () => setItems(await api.get("/atti")), []);
  useFocusEffect(React.useCallback(() => { load(); }, [load]));

  const { scegli: apriAtto } = useApriAtto();

  const eliminaAtto = (a: any) => {
    avviso("Elimina atto", `Eliminare "${a.titolo}"?`, [
      { text: "Annulla", style: "cancel" },
      { text: "Elimina", style: "destructive", onPress: async () => { await api.del(`/atti/${a.id}`); load(); } },
    ]);
  };

  return (
    <>
      <ScrollView contentContainerStyle={{ padding: SPACING.lg, paddingBottom: SPACING.xxxl + 80 }}>
        {!items ? <ActivityIndicator color={t.brand} /> : items.length === 0 ? (
          <View style={s.emptyBox}>
            <Feather name="file-text" size={40} color={t.onSurfaceTertiary} />
            <Text style={{ color: t.onSurfaceTertiary, marginTop: SPACING.sm }}>Nessun atto generato</Text>
          </View>
        ) : items.map((a) => (
          <SwipeToDelete key={a.id} testID={`atto-${a.id}`} onDelete={() => eliminaAtto(a)}>
            <Pressable testID={`atto-apri-${a.id}`} accessibilityRole="button" accessibilityLabel={`Apri atto ${a.titolo}`} onPress={() => apriAtto(a)} style={[s.row, { backgroundColor: t.surface }, SHADOW.card]}>
              <View style={[s.rowIcon, { backgroundColor: t.brandSecondary }]}><Feather name="file-text" size={18} color={t.brand} /></View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.onSurface, fontWeight: "600" }} numberOfLines={1}>{a.titolo}</Text>
                {a.pratica ? <Text style={{ color: t.onSurfaceSecondary, fontSize: 12, marginTop: 2 }} numberOfLines={1}>{a.pratica.oggetto}</Text> : null}
                <Text style={{ color: t.onSurfaceTertiary, fontSize: 11, marginTop: 2 }}>Bozza · {isoToDataIt(a.created_at?.slice(0, 10))}</Text>
              </View>
              <Feather name="download" size={16} color={t.onSurfaceTertiary} />
            </Pressable>
          </SwipeToDelete>
        ))}
      </ScrollView>

      <Pressable
        testID="calcolatori-fab-atti"
        accessibilityRole="button"
        accessibilityLabel="Apri i calcolatori"
        onPress={() => router.push({ pathname: "/(app)/calcolatori", params: { _t: String(Date.now()) } })}
        style={[s.fab, { backgroundColor: t.brand }, SHADOW.floating]}
      >
        <Feather name="plus" size={22} color={t.onBrand} />
      </Pressable>
    </>
  );
}

const s = StyleSheet.create({
  searchBox: { flexDirection: "row", alignItems: "center", borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: 10 },
  smallBtn: { paddingHorizontal: SPACING.lg, borderRadius: RADIUS.md, alignItems: "center", justifyContent: "center" },
  emptyBox: { alignItems: "center", paddingVertical: SPACING.xxl },
  card: { flexDirection: "row", alignItems: "center", gap: SPACING.md, padding: SPACING.md, borderRadius: RADIUS.lg, marginBottom: SPACING.sm },
  cardIcon: { width: 40, height: 40, borderRadius: RADIUS.md, alignItems: "center", justifyContent: "center" },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.md, padding: SPACING.md, borderRadius: RADIUS.lg, marginBottom: SPACING.sm },
  rowIcon: { width: 40, height: 40, borderRadius: RADIUS.md, alignItems: "center", justifyContent: "center" },
  fab: { position: "absolute", right: SPACING.lg, bottom: 104, width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", zIndex: 50, elevation: 12 },
});

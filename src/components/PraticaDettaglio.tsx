
import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform } from "react-native";
import { avviso } from "@/src/utils/avviso";
import { ruoloContenitore } from "@/src/utils/ruolo";
import { aggiungiFile } from "@/src/utils/fileForm";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { useTheme } from "@/src/ThemeContext";
import { api } from "@/src/api";
import { SPACING, RADIUS, SHADOW } from "@/src/theme";
import Header from "@/src/components/Header";
import SwipeBackScreen from "@/src/components/SwipeBackScreen";
import { useIsWide } from "@/src/web/useIsWide";
import { scegliAperturaDocumento } from "@/src/utils/apriDocumentoRemoto";
import { useApriAtto } from "@/src/utils/apriAtto";
import { sincronizzaSeConnesso } from "@/src/utils/calendarioDispositivo";
import { formatOra } from "@/src/utils/orario";
import { formatEuro, isoToDataIt } from "@/src/utils/formatoItaliano";
import TestataDettaglio from "@/src/web/TestataDettaglio";
import { nomeCliente } from "@/src/utils/cliente";

const TABS = ["Note", "Scadenze", "Parcelle", "Atti", "Documenti"] as const;
type Tab = typeof TABS[number];

// Dettaglio di una pratica. Usato dalla schermata `pratica/[id]` (telefono) e,
// con `embedded`, come pannello di destra della vista Pratiche su web >= 1024 px.
export default function PraticaDettaglio({ id, embedded, onEliminata }: { id: string; embedded?: boolean; onEliminata?: () => void }) {
  const wide = useIsWide();
  const { t } = useTheme();
  const router = useRouter();
  const [pratica, setPratica] = React.useState<any>(null);
  const [tab, setTab] = React.useState<Tab>("Note");
  const [note, setNote] = React.useState<any[]>([]);
  const [scadenze, setScadenze] = React.useState<any[]>([]);
  const [parcelle, setParcelle] = React.useState<any[]>([]);
  const [atti, setAtti] = React.useState<any[]>([]);
  const [documenti, setDocumenti] = React.useState<any[]>([]);
  const [showAdd, setShowAdd] = React.useState(false);
  const [addForm, setAddForm] = React.useState<any>({});
  const [checklist, setChecklist] = React.useState<{ testo: string; fatto: boolean }[]>([]);
  const [editingNota, setEditingNota] = React.useState<any>(null);
  const [nuovaVoce, setNuovaVoce] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [showEdit, setShowEdit] = React.useState(false);
  const [editForm, setEditForm] = React.useState<any>({});
  const [clienti, setClienti] = React.useState<any[]>([]);
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [savingAdd, setSavingAdd] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!id) return;
    const [p, n, sc, par, att, doc] = await Promise.all([
      api.get(`/pratiche/${id}`),
      api.get(`/pratiche/${id}/note`),
      api.get(`/scadenze?pratica_id=${id}`),
      api.get(`/parcelle?pratica_id=${id}`),
      api.get(`/atti?pratica_id=${id}`),
      api.get(`/documenti?pratica_id=${id}`),
    ]);
    setPratica(p); setNote(n); setScadenze(sc); setParcelle(par); setAtti(att); setDocumenti(doc);
  }, [id]);

  // useFocusEffect invece di useEffect: tornando indietro su questa
  // schermata (es. dopo aver caricato un documento o creato un cliente
  // altrove) resta montata sotto, quindi senza questo i dati non si
  // aggiornerebbero.
  useFocusEffect(React.useCallback(() => { load(); }, [load]));
  React.useEffect(() => { api.get("/clienti").then(setClienti).catch(() => {}); }, []);

  const salvaModifiche = async () => {
    setSavingEdit(true);
    try {
      const aggiornata = { ...pratica, ...editForm, valore_causa: Number(editForm.valore_causa) || 0 };
      delete (aggiornata as any).cliente;
      await api.put(`/pratiche/${id}`, aggiornata);
      setPratica({ ...pratica, ...editForm, valore_causa: Number(editForm.valore_causa) || 0 });
      setShowEdit(false);
      load();
    } catch (e: any) {
      avviso("Errore", e.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const STATI_PRATICA = ["Aperta", "Chiusa", "Archiviata"] as const;

  const cambiaStato = () => {
    avviso(
      "Cambia stato pratica",
      `Stato attuale: ${pratica.stato}`,
      [
        ...STATI_PRATICA.filter((st) => st !== pratica.stato).map((st) => ({
          text: st,
          onPress: async () => {
            try {
              const aggiornata = { ...pratica, stato: st };
              delete (aggiornata as any).cliente;
              await api.put(`/pratiche/${id}`, aggiornata);
              setPratica({ ...pratica, stato: st });
            } catch (e: any) {
              avviso("Errore", e.message || "Impossibile cambiare lo stato. Riprova.");
            }
          },
        })),
        { text: "Annulla", style: "cancel" as const },
      ]
    );
  };

  const openAdd = () => {
    setAddForm({ titolo: "", contenuto: "" });
    setChecklist([]);
    setEditingNota(null);
    setNuovaVoce("");
    setShowAdd(true);
  };

  const apriModificaNota = (n: any) => {
    setAddForm({ titolo: n.titolo || "", contenuto: n.contenuto || "" });
    setChecklist(n.checklist || []);
    setEditingNota(n);
    setNuovaVoce("");
    setTab("Note");
    setShowAdd(true);
  };

  const aggiungiVoceChecklist = () => {
    if (!nuovaVoce.trim()) return;
    setChecklist([...checklist, { testo: nuovaVoce.trim(), fatto: false }]);
    setNuovaVoce("");
  };

  const submitAdd = async () => {
    setSavingAdd(true);
    try {
      if (editingNota) {
        await api.put(`/note/${editingNota.id}`, { pratica_id: id, titolo: addForm.titolo, contenuto: addForm.contenuto, checklist, allegati: editingNota.allegati || [] });
      } else {
        await api.post("/note", { pratica_id: id, titolo: addForm.titolo, contenuto: addForm.contenuto, checklist });
      }
      setShowAdd(false); load();
    } catch (e: any) {
      avviso("Errore", e.message || String(e));
    } finally {
      setSavingAdd(false);
    }
  };

  const toggleChecklistItem = async (n: any, idx: number) => {
    const nuova = n.checklist.map((c: any, i: number) => (i === idx ? { ...c, fatto: !c.fatto } : c));
    await api.put(`/note/${n.id}`, { pratica_id: id, titolo: n.titolo, contenuto: n.contenuto, checklist: nuova, allegati: n.allegati || [] });
    load();
  };

  const caricaDocumento = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true, multiple: false });
      if (res.canceled || !res.assets?.[0]) return;
      const file = res.assets[0];
      setUploading(true);
      const form = new FormData();
      await aggiungiFile(form, "file", file);
      form.append("pratica_id", String(id));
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

  const apriPdfParcella = (p: any) => {
    scegliAperturaDocumento(`/parcelle/${p.id}/pdf`, `/parcelle/${p.id}/pdf/view-link`, `${p.numero || "parcella"}.pdf`);
  };

  // Emettere una parcella la rende definitiva (data di emissione fissata) e
  // produce subito il PDF, invece di essere due azioni separate.
  const emettiParcella = async (p: any) => {
    try {
      await api.patch(`/parcelle/${p.id}/emit`);
      await load();
      apriPdfParcella(p);
    } catch (e: any) {
      avviso("Errore", e.message || "Impossibile emettere la parcella. Riprova.");
    }
  };

  // Modificabile in qualsiasi momento, anche dopo l'emissione.
  const modificaParcella = (p: any) => {
    router.push({ pathname: "/(app)/calcolatori", params: { tab: "parcelle", editId: p.id, _t: String(Date.now()) } });
  };

  const eliminaDocumento = (doc: any) => {
    avviso("Elimina documento", `Eliminare "${doc.nome}"?`, [
      { text: "Annulla", style: "cancel" },
      { text: "Elimina", style: "destructive", onPress: async () => { await api.del(`/documenti/${doc.id}`); load(); } },
    ]);
  };

  const eliminaScadenza = (sc: any) => {
    avviso("Elimina scadenza", `Eliminare "${sc.titolo}"?`, [
      { text: "Annulla", style: "cancel" },
      { text: "Elimina", style: "destructive", onPress: async () => { await api.del(`/scadenze/${sc.id}`); sincronizzaSeConnesso(); load(); } },
    ]);
  };

  const { scegli: apriAtto } = useApriAtto();

  const eliminaAtto = (a: any) => {
    avviso("Elimina atto", `Eliminare "${a.titolo}"?`, [
      { text: "Annulla", style: "cancel" },
      { text: "Elimina", style: "destructive", onPress: async () => { await api.del(`/atti/${a.id}`); load(); } },
    ]);
  };

  const deletePratica = () => {
    avviso("Elimina pratica", "Sei sicuro di voler eliminare questa pratica? L'operazione non è reversibile.", [
      { text: "Annulla", style: "cancel" },
      {
        text: "Elimina",
        style: "destructive",
        onPress: async () => {
          try {
            await api.del(`/pratiche/${id}`);
            if (embedded) onEliminata?.(); else router.back();
          } catch (e: any) {
            avviso("Errore", e.message || "Impossibile eliminare la pratica. Riprova.");
          }
        },
      },
    ]);
  };

  if (!pratica) return <View style={{ flex: 1, backgroundColor: t.surface, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={t.brand} /></View>;

  const priColor = (p: string, done?: boolean) => done ? t.success : p === "alta" ? t.error : p === "media" ? t.warning : t.success;
  const statoColor = (st: string) => st === "Aperta" ? t.success : st === "Chiusa" ? t.error : t.onSurfaceTertiary;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.surfaceSecondary }}>
      {embedded ? (
        <TestataDettaglio
          occhiello="Pratica"
          titolo={pratica.oggetto}
          chips={[
            { testo: pratica.stato, colore: statoColor(pratica.stato), onPress: cambiaStato, testID: "cambia-stato-btn" },
            { testo: `Priorità ${pratica.priorita}`, colore: priColor(pratica.priorita) },
          ]}
          azioni={[
            { icona: "edit-2", etichetta: "Modifica", testID: "edit-pratica", onPress: () => { setEditForm({ oggetto: pratica.oggetto || "", controparte: pratica.controparte || "", tribunale: pratica.tribunale || "", valore_causa: String(pratica.valore_causa || ""), cliente_id: pratica.cliente_id || null }); setShowEdit(true); } },
            { icona: "trash-2", etichetta: "Elimina", testID: "delete-pratica", colore: t.error, onPress: deletePratica },
          ]}
          fatti={[
            { etichetta: "Cliente", valore: pratica.cliente ? nomeCliente(pratica.cliente) : undefined },
            { etichetta: "Controparte", valore: pratica.controparte },
            { etichetta: "Tribunale", valore: pratica.tribunale },
            { etichetta: "Valore causa", valore: pratica.valore_causa ? formatEuro(pratica.valore_causa) : undefined },
          ]}
          tabs={[
            { chiave: "Note", conteggio: note.length },
            { chiave: "Scadenze", conteggio: scadenze.length },
            { chiave: "Parcelle", conteggio: parcelle.length },
            { chiave: "Atti", conteggio: atti.length },
            { chiave: "Documenti", conteggio: documenti.length },
          ]}
          tabAttiva={tab}
          onTab={(k) => setTab(k as Tab)}
        />
      ) : (
        <Header
          variant="hero"
          title="Pratica"
          onBack={() => router.back()}
          backTestID="back-btn"
          right={
            <View style={{ flexDirection: "row", gap: SPACING.sm }}>
              <Pressable testID="edit-pratica" accessibilityRole="button" accessibilityLabel="Modifica pratica" onPress={() => { setEditForm({ oggetto: pratica.oggetto || "", controparte: pratica.controparte || "", tribunale: pratica.tribunale || "", valore_causa: String(pratica.valore_causa || ""), cliente_id: pratica.cliente_id || null }); setShowEdit(true); }} style={{ width: 38, height: 38, borderRadius: RADIUS.pill, alignItems: "center", justifyContent: "center", backgroundColor: t.surfaceSecondary }}>
                <Feather name="edit-2" size={17} color={t.onSurfaceSecondary} />
              </Pressable>
              <Pressable testID="delete-pratica" accessibilityRole="button" accessibilityLabel="Elimina pratica" onPress={deletePratica} style={{ width: 38, height: 38, borderRadius: RADIUS.pill, alignItems: "center", justifyContent: "center", backgroundColor: t.surfaceSecondary }}>
                <Feather name="trash-2" size={18} color={t.error} />
              </Pressable>
            </View>
          }
        />
      )}
      <ScrollView stickyHeaderIndices={embedded ? undefined : [1]} contentContainerStyle={{ paddingBottom: SPACING.xxxl }}>
        {!embedded && (
          <>
        <View style={{ padding: SPACING.lg }}>
          <View style={[s.infoCard, { backgroundColor: t.surface }, SHADOW.card]}>
            <Text style={[s.title, { color: t.onSurface }]}>{pratica.oggetto}</Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: SPACING.sm, flexWrap: "wrap" }}>
              <Pressable testID="cambia-stato-btn" accessibilityRole="button" accessibilityLabel="Cambia stato" onPress={cambiaStato} style={[s.tag, { backgroundColor: statoColor(pratica.stato) + "22", flexDirection: "row", alignItems: "center", gap: 4 }]}>
                <Text style={{ color: statoColor(pratica.stato), fontSize: 11, fontWeight: "700" }}>{pratica.stato}</Text>
                <Feather name="chevron-down" size={11} color={statoColor(pratica.stato)} />
              </Pressable>
              <View style={[s.tag, { backgroundColor: priColor(pratica.priorita) + "22" }]}><Text style={{ color: priColor(pratica.priorita), fontSize: 11, fontWeight: "700" }}>Priorità {pratica.priorita}</Text></View>
            </View>
            <View style={{ marginTop: SPACING.md, gap: 6 }}>
              {pratica.cliente ? <View style={s.infoRow}><Feather name="user" size={14} color={t.onSurfaceTertiary} /><Text style={{ color: t.onSurfaceSecondary, fontSize: 13 }}>{pratica.cliente.ragione_sociale || `${pratica.cliente.nome} ${pratica.cliente.cognome || ""}`}</Text></View> : null}
              {pratica.controparte ? <View style={s.infoRow}><Feather name="users" size={14} color={t.onSurfaceTertiary} /><Text style={{ color: t.onSurfaceSecondary, fontSize: 13 }}>vs {pratica.controparte}</Text></View> : null}
              {pratica.tribunale ? <View style={s.infoRow}><Feather name="home" size={14} color={t.onSurfaceTertiary} /><Text style={{ color: t.onSurfaceSecondary, fontSize: 13 }}>{pratica.tribunale}</Text></View> : null}
              {pratica.valore_causa ? <View style={s.infoRow}><Feather name="dollar-sign" size={14} color={t.onSurfaceTertiary} /><Text style={{ color: t.onSurfaceSecondary, fontSize: 13, fontVariant: ["tabular-nums"] }}>{formatEuro(pratica.valore_causa)}</Text></View> : null}
            </View>
          </View>
        </View>

        <View style={{ backgroundColor: t.surfaceSecondary, paddingBottom: SPACING.sm }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: SPACING.lg, gap: 8, height: 48, alignItems: "center" }}>
            {TABS.map((tb) => (
              <Pressable key={tb} testID={`tab-${tb}`} accessibilityRole="tab" accessibilityState={{ selected: tab === tb }} onPress={() => setTab(tb)} style={{ flexShrink: 0, height: 36, paddingHorizontal: 14, borderRadius: RADIUS.pill, backgroundColor: tab === tb ? t.brand : t.surface, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: tab === tb ? t.onBrand : t.onSurfaceSecondary, fontSize: 12, fontWeight: "600" }}>{tb}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

          </>
        )}

        <View style={{ padding: SPACING.lg }}>
          {tab === "Note" && (
            <>
              <Pressable testID="add-nota-inline" accessibilityRole="button" onPress={openAdd} style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: SPACING.md, borderRadius: RADIUS.lg, backgroundColor: t.brandSecondary, marginBottom: SPACING.md }}>
                <Feather name="plus-circle" size={16} color={t.brand} />
                <Text style={{ color: t.brand, fontWeight: "700", fontSize: 13 }}>Aggiungi nota</Text>
              </Pressable>
              {note.length === 0 ? <Text style={{ color: t.onSurfaceTertiary, fontStyle: "italic" }}>Nessuna nota</Text> :
              note.map((n) => (
                <View key={n.id} style={[s.card, { backgroundColor: t.surface }, SHADOW.card]}>
                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                  {n.titolo ? <Text style={{ flex: 1, color: t.onSurface, fontWeight: "700", marginBottom: 4 }}>{n.titolo}</Text> : <View style={{ flex: 1 }} />}
                  <Pressable testID={`modifica-nota-${n.id}`} accessibilityRole="button" accessibilityLabel="Modifica nota" onPress={() => apriModificaNota(n)} hitSlop={8} style={{ padding: 2 }}>
                    <Feather name="edit-2" size={15} color={t.onSurfaceTertiary} />
                  </Pressable>
                </View>
                {n.contenuto ? <Text style={{ color: t.onSurfaceSecondary, fontSize: 13 }}>{n.contenuto}</Text> : null}
                {(n.checklist || []).length > 0 ? (
                  <View style={{ marginTop: SPACING.sm, gap: 2 }}>
                    <Text style={{ color: t.onSurfaceTertiary, fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>
                      Da fare ({n.checklist.filter((c: any) => c.fatto).length}/{n.checklist.length})
                    </Text>
                    {n.checklist.map((c: any, i: number) => (
                      <Pressable key={i} accessibilityRole="checkbox" accessibilityState={{ checked: c.fatto }} onPress={() => toggleChecklistItem(n, i)} hitSlop={4} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}>
                        <Feather name={c.fatto ? "check-square" : "square"} size={20} color={c.fatto ? t.success : t.onSurfaceTertiary} />
                        <Text style={{ flex: 1, color: t.onSurface, fontSize: 13, textDecorationLine: c.fatto ? "line-through" : "none", opacity: c.fatto ? 0.6 : 1 }}>{c.testo}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            ))}
            </>
          )}
          {tab === "Scadenze" && (
            scadenze.length === 0 ? <Text style={{ color: t.onSurfaceTertiary, fontStyle: "italic" }}>Nessuna scadenza</Text> :
            scadenze.map((sc) => (
              <View key={sc.id} style={[{ flexDirection: "row", borderRadius: RADIUS.lg, marginBottom: SPACING.sm, overflow: "hidden", backgroundColor: t.surface }, SHADOW.card]}>
                <View style={{ width: 4, backgroundColor: priColor(sc.priorita, sc.completata) }} />
                <View style={{ flex: 1, padding: SPACING.md }}>
                  <Text style={{ color: t.onSurface, fontWeight: "700" }}>{sc.titolo}</Text>
                  <Text style={{ color: t.onSurfaceTertiary, fontSize: 12, marginTop: 2, fontVariant: ["tabular-nums"] }}>{isoToDataIt(sc.data)} · {formatOra(sc.ora)} · {sc.categoria}</Text>
                </View>
                {!sc.completata ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Segna come completata" onPress={() => api.patch(`/scadenze/${sc.id}/complete`).then(load)} style={{ padding: SPACING.md, justifyContent: "center" }}>
                    <Feather name="check" size={18} color={t.success} />
                  </Pressable>
                ) : null}
                <Pressable accessibilityRole="button" accessibilityLabel="Elimina scadenza" onPress={() => eliminaScadenza(sc)} style={{ padding: SPACING.md, justifyContent: "center" }}>
                  <Feather name="trash-2" size={18} color={t.error} />
                </Pressable>
              </View>
            ))
          )}
          {tab === "Parcelle" && (
            parcelle.length === 0 ? <Text style={{ color: t.onSurfaceTertiary, fontStyle: "italic" }}>Nessuna parcella collegata</Text> :
            parcelle.map((p) => (
              <View key={p.id} style={[s.card, { backgroundColor: t.surface }, SHADOW.card]}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={{ color: t.onSurface, fontWeight: "800", fontSize: 16, fontVariant: ["tabular-nums"] }}>€ {p.calcolo?.totale?.toFixed(2) || "0.00"}</Text>
                  <View style={{ backgroundColor: (p.emessa ? t.success : t.warning) + "22", paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.pill }}>
                    <Text style={{ color: p.emessa ? t.success : t.warning, fontSize: 10, fontWeight: "700" }}>{p.emessa ? "EMESSA" : "BOZZA"}</Text>
                  </View>
                </View>
                {p.titolo ? <Text style={{ color: t.onSurface, fontSize: 13, fontWeight: "600", marginTop: 2 }} numberOfLines={1}>{p.titolo}</Text> : null}
                <View style={{ flexDirection: "row", gap: 8, marginTop: SPACING.sm }}>
                  {p.emessa ? (
                    <Pressable testID={`pdf-parcella-${p.id}`} accessibilityRole="button" accessibilityLabel="Scarica PDF della parcella" onPress={() => apriPdfParcella(p)} style={{ flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", padding: 10, borderRadius: RADIUS.md, backgroundColor: t.brand }}>
                      <Feather name="download" size={14} color={t.onBrand} />
                      <Text style={{ color: t.onBrand, fontWeight: "700", fontSize: 12 }}>PDF</Text>
                    </Pressable>
                  ) : (
                    <Pressable testID={`emetti-parcella-${p.id}`} accessibilityRole="button" onPress={() => emettiParcella(p)} style={{ flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", padding: 10, borderRadius: RADIUS.md, backgroundColor: t.brand }}>
                      <Feather name="check-circle" size={14} color={t.onBrand} />
                      <Text style={{ color: t.onBrand, fontWeight: "700", fontSize: 12 }}>Emetti</Text>
                    </Pressable>
                  )}
                  <Pressable testID={`modifica-parcella-${p.id}`} accessibilityRole="button" onPress={() => modificaParcella(p)} style={{ flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", padding: 10, borderRadius: RADIUS.md, backgroundColor: t.surfaceSecondary, borderWidth: 1, borderColor: t.border }}>
                    <Feather name="edit-2" size={14} color={t.onSurface} />
                    <Text style={{ color: t.onSurface, fontWeight: "700", fontSize: 12 }}>Modifica</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
          {tab === "Atti" && (
            <>
              {atti.length === 0 ? <Text style={{ color: t.onSurfaceTertiary, fontStyle: "italic" }}>Nessun atto generato</Text> :
                atti.map((a) => (
                  <Pressable key={a.id} testID={`atto-apri-${a.id}`} accessibilityRole={ruoloContenitore} accessibilityLabel={`Apri atto ${a.titolo}`} onPress={() => apriAtto(a)} style={[{ flexDirection: "row", alignItems: "center", gap: SPACING.md, padding: SPACING.md, borderRadius: RADIUS.lg, backgroundColor: t.surface, marginBottom: SPACING.sm }, SHADOW.card]}>
                    <View style={[s.docIcon, { backgroundColor: t.brandSecondary }]}><Feather name="file-text" size={16} color={t.brand} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: t.onSurface, fontWeight: "600" }} numberOfLines={1}>{a.titolo}</Text>
                      <Text style={{ color: t.onSurfaceTertiary, fontSize: 11, marginTop: 2 }}>Bozza · {isoToDataIt(a.created_at?.slice(0, 10))}</Text>
                    </View>
                    <Pressable accessibilityRole="button" accessibilityLabel="Elimina atto" onPress={() => eliminaAtto(a)} hitSlop={8}><Feather name="trash-2" size={16} color={t.error} /></Pressable>
                  </Pressable>
                ))}
            </>
          )}
          {tab === "Documenti" && (
            <>
              {documenti.length === 0 ? <Text style={{ color: t.onSurfaceTertiary, fontStyle: "italic" }}>Nessun documento nel fascicolo</Text> :
                documenti.map((d) => (
                  <Pressable key={d.id} accessibilityRole={ruoloContenitore} onPress={() => apriDocumento(d)} style={[{ flexDirection: "row", alignItems: "center", gap: SPACING.md, padding: SPACING.md, borderRadius: RADIUS.lg, backgroundColor: t.surface, marginBottom: SPACING.sm }, SHADOW.card]}>
                    <View style={[s.docIcon, { backgroundColor: t.brandSecondary }]}><Feather name="file-text" size={16} color={t.brand} /></View>
                    <Text style={{ flex: 1, color: t.onSurface, fontWeight: "600" }} numberOfLines={1}>{d.nome}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Elimina documento" onPress={() => eliminaDocumento(d)} hitSlop={8}><Feather name="trash-2" size={16} color={t.error} /></Pressable>
                  </Pressable>
                ))}
            </>
          )}
        </View>
      </ScrollView>

      {tab === "Documenti" ? (
        <Pressable testID="pratica-doc-upload" accessibilityRole="button" accessibilityLabel="Carica documento" onPress={caricaDocumento} disabled={uploading} style={[s.fab, { backgroundColor: t.brand }]}>
          {uploading ? <ActivityIndicator color={t.onBrand} /> : <Feather name="upload" size={22} color={t.onBrand} />}
        </Pressable>
      ) : tab === "Scadenze" || tab === "Parcelle" || tab === "Atti" ? (
        <Pressable testID="fab-add" accessibilityRole="button" accessibilityLabel="Apri i calcolatori per questa pratica" onPress={() => router.push({ pathname: "/(app)/calcolatori", params: { praticaId: id, _t: String(Date.now()) } })} style={[s.fab, { backgroundColor: t.brand }]}>
          <Feather name="plus" size={24} color={t.onBrand} />
        </Pressable>
      ) : null}

      {showEdit ? (
        <SwipeBackScreen edges={["top"]} style={{ backgroundColor: t.surface }} onDismiss={() => setShowEdit(false)} finestra={{ larghezza: 720, altezza: 680 }}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
            <Header variant="hero" title="Modifica pratica" onBack={() => setShowEdit(false)} />
            <ScrollView contentContainerStyle={{ padding: SPACING.lg }} keyboardShouldPersistTaps="handled">
              <View style={wide ? { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" } : undefined}>
              {["oggetto", "controparte", "tribunale"].map((k) => (
                <View key={k} style={{ marginBottom: SPACING.md, ...(wide ? { width: k === "oggetto" ? "100%" : "48.5%" } : null) }}>
                  <Text style={[s.lbl, { color: t.onSurfaceSecondary }]}>{k}</Text>
                  <TextInput
                    testID={`edit-pratica-${k}`}
                    accessibilityLabel={k}
                    value={editForm[k]}
                    onChangeText={(v) => setEditForm({ ...editForm, [k]: v })}
                    style={[s.input, { backgroundColor: t.surfaceSecondary, color: t.onSurface, borderColor: t.border }]}
                    placeholderTextColor={t.onSurfaceTertiary}
                  />
                </View>
              ))}
              <View style={{ marginBottom: SPACING.md, ...(wide ? { width: "48.5%" } : null) }}>
                <Text style={[s.lbl, { color: t.onSurfaceSecondary }]}>Valore causa €</Text>
                <TextInput testID="edit-pratica-valore" accessibilityLabel="Valore causa €" value={editForm.valore_causa} onChangeText={(v) => setEditForm({ ...editForm, valore_causa: v })} keyboardType="numeric" style={[s.input, { backgroundColor: t.surfaceSecondary, color: t.onSurface, borderColor: t.border }]} />
              </View>
              </View>
              <Text style={[s.lbl, { color: t.onSurfaceSecondary }]}>Cliente</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.lg }} contentContainerStyle={{ gap: 8 }}>
                <Pressable accessibilityRole="button" accessibilityLabel="Nessun cliente" onPress={() => setEditForm({ ...editForm, cliente_id: null })} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.pill, backgroundColor: editForm.cliente_id ? t.surfaceSecondary : t.brand, borderWidth: 1, borderColor: t.border }}>
                  <Text style={{ color: editForm.cliente_id ? t.onSurfaceSecondary : t.onBrand, fontSize: 12 }}>Nessuno</Text>
                </Pressable>
                {clienti.map((c) => (
                  <Pressable key={c.id} accessibilityRole="radio" accessibilityLabel={c.ragione_sociale || `${c.nome} ${c.cognome || ""}`} accessibilityState={{ checked: editForm.cliente_id === c.id }} onPress={() => setEditForm({ ...editForm, cliente_id: c.id })} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.pill, backgroundColor: editForm.cliente_id === c.id ? t.brand : t.surfaceSecondary, borderWidth: 1, borderColor: t.border }}>
                    <Text style={{ color: editForm.cliente_id === c.id ? t.onBrand : t.onSurfaceSecondary, fontSize: 12 }}>{c.ragione_sociale || `${c.nome} ${c.cognome || ""}`}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Pressable testID="save-edit-pratica" accessibilityRole="button" onPress={salvaModifiche} disabled={savingEdit} style={{ backgroundColor: t.brand, padding: SPACING.md, borderRadius: RADIUS.md, alignItems: "center", opacity: savingEdit ? 0.6 : 1 }}>
                <Text style={{ color: t.onBrand, fontWeight: "700" }}>{savingEdit ? "Salvataggio..." : "Salva modifiche"}</Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </SwipeBackScreen>
      ) : null}

      {showAdd ? (
        <SwipeBackScreen edges={["top"]} style={{ backgroundColor: t.surface }} onDismiss={() => setShowAdd(false)} finestra={{ larghezza: 640, altezza: 700 }}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
            <Header variant="hero" title={editingNota ? "Modifica nota" : "Aggiungi nota"} onBack={() => setShowAdd(false)} />
            <ScrollView contentContainerStyle={{ padding: SPACING.lg }}>
              <Text style={s.lbl}>Titolo</Text>
              <TextInput testID="add-titolo" accessibilityLabel="Titolo" value={addForm.titolo || ""} onChangeText={(v) => setAddForm({ ...addForm, titolo: v })} style={[s.input, { backgroundColor: t.surfaceSecondary, color: t.onSurface, borderColor: t.border }]} />
              <Text style={s.lbl}>Contenuto</Text>
              <TextInput testID="add-contenuto" accessibilityLabel="Contenuto" multiline value={addForm.contenuto || ""} onChangeText={(v) => setAddForm({ ...addForm, contenuto: v })} style={[s.input, { minHeight: 100, backgroundColor: t.surfaceSecondary, color: t.onSurface, borderColor: t.border, textAlignVertical: "top" }]} />
              <Text style={[s.lbl, { marginTop: SPACING.md }]}>Checklist</Text>
              {checklist.map((c, i) => (
                <Pressable key={i} accessibilityRole="checkbox" accessibilityState={{ checked: c.fatto }} onPress={() => setChecklist(checklist.map((it, idx) => idx === i ? { ...it, fatto: !it.fatto } : it))} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 }}>
                  <Feather name={c.fatto ? "check-square" : "square"} size={18} color={c.fatto ? t.success : t.onSurfaceTertiary} />
                  <Text style={{ flex: 1, color: t.onSurface, fontSize: 13, textDecorationLine: c.fatto ? "line-through" : "none", opacity: c.fatto ? 0.6 : 1 }}>{c.testo}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="Rimuovi voce checklist" onPress={() => setChecklist(checklist.filter((_, idx) => idx !== i))} hitSlop={8} style={{ padding: 4 }}><Feather name="x" size={14} color={t.error} /></Pressable>
                </Pressable>
              ))}
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput testID="add-checklist-item" accessibilityLabel="Nuova voce checklist" value={nuovaVoce} onChangeText={setNuovaVoce} placeholder="Nuova voce checklist" placeholderTextColor={t.onSurfaceTertiary} style={[s.input, { flex: 1, backgroundColor: t.surfaceSecondary, color: t.onSurface, borderColor: t.border }]} />
                <Pressable accessibilityRole="button" accessibilityLabel="Aggiungi voce checklist" onPress={aggiungiVoceChecklist} style={{ paddingHorizontal: SPACING.md, borderRadius: RADIUS.md, backgroundColor: t.brandSecondary, alignItems: "center", justifyContent: "center" }}>
                  <Feather name="plus" size={18} color={t.onBrandSecondary} />
                </Pressable>
              </View>
              <Text style={{ color: t.onSurfaceTertiary, fontSize: 11, marginTop: SPACING.sm }}>
                {'Per allegare un file a questa pratica usa la tab "Documenti".'}
              </Text>
              <Pressable testID="submit-add" accessibilityRole="button" onPress={submitAdd} disabled={savingAdd} style={{ marginTop: SPACING.xl, backgroundColor: t.brand, padding: SPACING.md, borderRadius: RADIUS.md, alignItems: "center", opacity: savingAdd ? 0.6 : 1 }}>
                <Text style={{ color: t.onBrand, fontWeight: "700" }}>{savingAdd ? "Salvataggio..." : "Salva"}</Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </SwipeBackScreen>
      ) : null}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  infoCard: { borderRadius: RADIUS.lg, padding: SPACING.lg },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  numero: { fontSize: 12, fontWeight: "800" },
  title: { fontSize: 20, fontWeight: "800", marginTop: 4 },
  tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  card: { padding: SPACING.md, borderRadius: RADIUS.lg, marginBottom: SPACING.sm },
  docIcon: { width: 36, height: 36, borderRadius: RADIUS.md, alignItems: "center", justifyContent: "center" },
  fab: { position: "absolute", right: SPACING.lg, bottom: SPACING.lg + 8, width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", ...SHADOW.floating },
  lbl: { fontSize: 11, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5, marginTop: SPACING.md, marginBottom: SPACING.xs, color: "#64748B" },
  input: { borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.md, fontSize: 14 },
});

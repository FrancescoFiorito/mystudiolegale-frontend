import React from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTheme } from "@/src/ThemeContext";
import { useAuth, useHasPerm } from "@/src/AuthContext";
import { api } from "@/src/api";
import { FONT } from "@/src/theme";
import { nomeCliente } from "@/src/utils/cliente";
import { formatEuro } from "@/src/utils/formatoItaliano";
import { formatOra, chiaveOrdinamentoOra } from "@/src/utils/orario";

type Kpi = { pratiche_aperte: number; pratiche_chiuse: number; scadenze_oggi: number; scadenze_settimana: number };

const ISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const giorniA = (iso: string) => Math.round((new Date(iso + "T00:00:00").getTime() - new Date(ISO(new Date()) + "T00:00:00").getTime()) / 86400000);
const etichettaGiorno = (iso: string) => {
  const n = giorniA(iso);
  if (n === 0) return "Oggi";
  if (n === 1) return "Domani";
  return new Date(iso + "T00:00:00").toLocaleDateString("it-IT", { weekday: "short", day: "numeric" }).replace(/^\w/, (c) => c.toUpperCase());
};

const AZIONE_ICON: Record<string, string> = { creata: "plus-circle", creato: "plus-circle", modificata: "edit-2", modificato: "edit-2", eliminata: "trash-2", eliminato: "trash-2", caricato: "upload", login: "log-in", emessa: "check-circle" };

function Scheda({ icona, titolo, link, onLink, badge, children, testID }: { icona?: string; titolo: string; link?: string; onLink?: () => void; badge?: React.ReactNode; children: React.ReactNode; testID?: string }) {
  const { t } = useTheme();
  return (
    <View testID={testID} style={{ backgroundColor: t.surface, borderWidth: 1, borderColor: t.border, borderRadius: 12, overflow: "hidden" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: t.divider }}>
        {icona ? <Feather name={icona as any} size={15} color={t.onSurfaceSecondary} /> : null}
        <Text style={{ color: t.onSurface, fontSize: 13.5, fontWeight: "700" }}>{titolo}</Text>
        {badge}
        {link ? <Pressable onPress={onLink} accessibilityRole="link" style={{ marginLeft: "auto" }}><Text style={{ color: t.brand, fontSize: 12, fontWeight: "600" }}>{link} →</Text></Pressable> : null}
      </View>
      {children}
    </View>
  );
}

function Chip({ testo, tono }: { testo: string; tono: "err" | "warn" | "ok" | "brand" | "neutro" }) {
  const { t } = useTheme();
  const c = tono === "err" ? t.error : tono === "warn" ? t.warning : tono === "ok" ? t.success : tono === "brand" ? t.brand : t.onSurfaceSecondary;
  return <View style={{ backgroundColor: c + "22", paddingHorizontal: 9, paddingVertical: 2, borderRadius: 999 }}><Text style={{ color: c, fontSize: 11.5, fontWeight: "600" }}>{testo}</Text></View>;
}

// Dashboard a griglia per web >= 1024 px: schede KPI, scadenze imminenti,
// pratiche recenti, prossimi impegni, attivita' recente e azioni rapide.
export default function DashboardWeb({ kpi, onNuovaPratica }: { kpi: Kpi; onNuovaPratica: () => void }) {
  const { t } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const puoVedereAudit = useHasPerm("view_audit");
  const [scadenze, setScadenze] = React.useState<any[]>([]);
  const [pratiche, setPratiche] = React.useState<any[]>([]);
  const [log, setLog] = React.useState<any[]>([]);

  React.useEffect(() => {
    api.get("/scadenze").then(setScadenze).catch(() => {});
    api.get("/pratiche").then(setPratiche).catch(() => {});
    if (puoVedereAudit) api.get("/audit-log").then((l: any[]) => setLog((l || []).slice(0, 5))).catch(() => {});
  }, [puoVedereAudit]);

  const oggi = ISO(new Date());
  const aperte = scadenze.filter((s) => !s.completata && s.data >= oggi).sort((a, b) => (a.data + chiaveOrdinamentoOra(a.ora)).localeCompare(b.data + chiaveOrdinamentoOra(b.ora)));
  const imminenti = aperte.slice(0, 5);
  const impegni = aperte.filter((s) => s.ora).slice(0, 6);
  const recenti = [...pratiche].sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || ""))).slice(0, 5);
  const dataEstesa = new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(/^\w/, (c) => c.toUpperCase());
  const saluto = new Date().getHours() < 13 ? "Buongiorno" : new Date().getHours() < 18 ? "Buon pomeriggio" : "Buonasera";
  const vaiCal = (view: string, day?: string) => router.push({ pathname: "/(app)/calendario", params: { view, ...(day ? { day } : {}), _t: String(Date.now()) } });
  const vaiPratiche = (stato?: string) => router.push({ pathname: "/(app)/archivio", params: { tab: "pratiche", ...(stato ? { stato } : {}), _t: String(Date.now()) } });

  const schede = [
    { id: "stat-pratiche-aperte", etichetta: "Pratiche aperte", valore: kpi.pratiche_aperte, icona: "folder", col: t.brand, bg: t.brandSecondary, onPress: () => vaiPratiche("Aperta") },
    { id: "stat-pratiche-chiuse", etichetta: "Pratiche chiuse", valore: kpi.pratiche_chiuse, icona: "check-circle", col: t.success, bg: t.success + "22", onPress: () => vaiPratiche("Chiusa") },
    { id: "stat-scadenze-oggi", etichetta: "Scadenze oggi", valore: kpi.scadenze_oggi, icona: "alert-circle", col: t.error, bg: t.error + "22", onPress: () => vaiCal("Giorno") },
    { id: "stat-scadenze-settimana", etichetta: "Questa settimana", valore: kpi.scadenze_settimana, icona: "clock", col: t.warning, bg: t.warning + "22", onPress: () => vaiCal("Settimana") },
  ];

  const Riga = ({ children, ultima }: { children: React.ReactNode; ultima?: boolean }) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: ultima ? 0 : 1, borderBottomColor: t.divider }}>{children}</View>
  );

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 26, gap: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <Text style={{ color: t.onSurface, fontFamily: FONT.serif, fontSize: 19 }}>{saluto}{user?.nome ? `, ${user.nome}` : ""}.</Text>
        <Text style={{ color: t.onSurfaceTertiary, fontSize: 13 }}>{dataEstesa}{kpi.scadenze_settimana > 0 ? ` · ${kpi.scadenze_settimana} ${kpi.scadenze_settimana === 1 ? "scadenza" : "scadenze"} questa settimana` : ""}</Text>
      </View>

      <View style={{ flexDirection: "row", gap: 14 }}>
        {schede.map((s) => (
          <Pressable key={s.id} testID={s.id} accessibilityRole="button" accessibilityLabel={s.etichetta} accessibilityValue={{ text: String(s.valore) }} onPress={s.onPress} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 13, padding: 16, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: t.border, backgroundColor: t.surface }}>
            <View style={{ width: 42, height: 42, borderRadius: 11, backgroundColor: s.bg, alignItems: "center", justifyContent: "center" }}><Feather name={s.icona as any} size={20} color={s.col} /></View>
            <View>
              <Text style={{ color: t.onSurface, fontFamily: FONT.serif, fontSize: 28, lineHeight: 30, fontVariant: ["tabular-nums"] }}>{s.valore}</Text>
              <Text style={{ color: t.onSurface, fontWeight: "600", fontSize: 13, marginTop: 3 }}>{s.etichetta}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <View style={{ flexDirection: "row", gap: 16, alignItems: "flex-start" }}>
        <View style={{ flex: 1, minWidth: 0, gap: 16 }}>
          <Scheda testID="scheda-scadenze" icona="clock" titolo="Scadenze imminenti" badge={kpi.scadenze_oggi > 0 ? <Chip testo={`${kpi.scadenze_oggi} oggi`} tono="err" /> : null} link="Vedi tutte" onLink={() => vaiCal("Settimana")}>
            {imminenti.length === 0 ? <Text style={{ color: t.onSurfaceTertiary, fontStyle: "italic", padding: 16 }}>Nessuna scadenza in programma</Text> : imminenti.map((s, i) => {
              const n = giorniA(s.data);
              return (
                <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={s.titolo} onPress={() => vaiCal("Mese", s.data)}>
                  <Riga ultima={i === imminenti.length - 1}>
                    <Text style={{ width: 62, color: t.onSurface, fontWeight: "700", fontSize: 13, fontVariant: ["tabular-nums"] }}>{etichettaGiorno(s.data)}</Text>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={{ color: t.onSurface, fontWeight: "700", fontSize: 13 }}>{s.titolo}</Text>
                      {s.pratica?.oggetto ? <Text numberOfLines={1} style={{ color: t.onSurfaceTertiary, fontSize: 11.5, marginTop: 1 }}>{s.pratica.oggetto}</Text> : null}
                    </View>
                    <Chip testo={n === 0 ? "Oggi" : `${n} gg`} tono={n <= 2 ? "err" : "warn"} />
                  </Riga>
                </Pressable>
              );
            })}
          </Scheda>

          <Scheda testID="scheda-pratiche-recenti" icona="folder" titolo="Pratiche recenti" link="Tutte le pratiche" onLink={() => vaiPratiche()}>
            {recenti.length === 0 ? <Text style={{ color: t.onSurfaceTertiary, fontStyle: "italic", padding: 16 }}>Nessuna pratica</Text> : recenti.map((p, i) => (
              <Pressable key={p.id} testID={`dash-pratica-${p.id}`} accessibilityRole="button" accessibilityLabel={p.oggetto} onPress={() => router.push({ pathname: "/(app)/pratica/[id]", params: { id: p.id } })}>
                <Riga ultima={i === recenti.length - 1}>
                  {p.numero ? <Text style={{ width: 66, color: t.onSurfaceSecondary, fontSize: 12.5, fontVariant: ["tabular-nums"] }}>{p.numero}</Text> : null}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ color: t.onSurface, fontWeight: "700", fontSize: 13 }}>{p.oggetto}</Text>
                    <Text numberOfLines={1} style={{ color: t.onSurfaceTertiary, fontSize: 11.5 }}>{[p.cliente && nomeCliente(p.cliente), p.tribunale].filter(Boolean).join(" · ")}</Text>
                  </View>
                  <Chip testo={p.stato} tono={p.stato === "Aperta" ? "brand" : p.stato === "Chiusa" ? "ok" : "neutro"} />
                  <Text style={{ width: 90, textAlign: "right", color: t.onSurface, fontSize: 12.5, fontVariant: ["tabular-nums"] }}>{p.valore_causa ? formatEuro(p.valore_causa) : "—"}</Text>
                </Riga>
              </Pressable>
            ))}
          </Scheda>
        </View>

        <View style={{ width: 360, gap: 16 }}>
          <Scheda testID="scheda-impegni" icona="calendar" titolo="Prossimi impegni" link="Calendario" onLink={() => vaiCal("Mese")}>
            {impegni.length === 0 ? <Text style={{ color: t.onSurfaceTertiary, fontStyle: "italic", padding: 16 }}>Nessun impegno in programma</Text> : impegni.map((e, i) => (
              <Pressable key={e.id} accessibilityRole="button" accessibilityLabel={e.titolo} onPress={() => vaiCal("Mese", e.data)}>
                <Riga ultima={i === impegni.length - 1}>
                  <View style={{ width: 54 }}>
                    <Text style={{ color: t.onSurfaceSecondary, fontWeight: "700", fontSize: 13, fontVariant: ["tabular-nums"] }}>{formatOra(e.ora)}</Text>
                    <Text style={{ color: t.onSurfaceTertiary, fontSize: 10.5 }}>{etichettaGiorno(e.data)}</Text>
                  </View>
                  <View style={{ width: 3, alignSelf: "stretch", borderRadius: 2, backgroundColor: e.priorita === "alta" ? t.gold : t.brand }} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ color: t.onSurface, fontWeight: "700", fontSize: 13 }}>{e.titolo}</Text>
                    {e.categoria ? <Text numberOfLines={1} style={{ color: t.onSurfaceTertiary, fontSize: 11.5, textTransform: "capitalize" }}>{e.categoria}</Text> : null}
                  </View>
                </Riga>
              </Pressable>
            ))}
          </Scheda>

          {puoVedereAudit && log.length > 0 ? (
            <Scheda testID="scheda-attivita" icona="activity" titolo="Attività recente" link="Registro" onLink={() => router.push("/(app)/audit")}>
              {log.map((l, i) => (
                <Riga key={l.id} ultima={i === log.length - 1}>
                  <Feather name={(AZIONE_ICON[l.azione] || "activity") as any} size={14} color={t.onSurfaceSecondary} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={2} style={{ color: t.onSurface, fontSize: 12.5 }}><Text style={{ fontWeight: "700" }}>{String(l.user_email || "").split("@")[0]}</Text> · {l.azione} {l.entita}</Text>
                    {l.dettagli ? <Text numberOfLines={1} style={{ color: t.onSurfaceTertiary, fontSize: 11.5 }}>{l.dettagli}</Text> : null}
                  </View>
                </Riga>
              ))}
            </Scheda>
          ) : null}

          <Scheda titolo="Azioni rapide">
            <View style={{ padding: 12, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {[
                { id: "nuova-pratica-btn", icona: "folder-plus", et: "Nuova pratica", tasto: "N", onPress: onNuovaPratica },
                { id: "azione-clienti", icona: "user-plus", et: "Nuovo cliente", tasto: "C", onPress: () => router.push({ pathname: "/(app)/clienti", params: { autoNew: "1", _t: String(Date.now()) } }) },
                { id: "azione-scadenza", icona: "clock", et: "Nuova scadenza", tasto: "S", onPress: () => vaiCal("Mese") },
                { id: "calcolatori-btn", icona: "percent", et: "Calcolatori", tasto: "L", onPress: () => router.push({ pathname: "/(app)/calcolatori", params: { _t: String(Date.now()) } }) },
              ].map((a) => (
                <Pressable key={a.id} testID={a.id} accessibilityRole="button" onPress={a.onPress} style={{ width: "48%", flexGrow: 1, flexDirection: "row", alignItems: "center", gap: 7, height: 36, paddingHorizontal: 12, borderRadius: 9, borderWidth: 1, borderColor: t.borderStrong, backgroundColor: t.surface }}>
                  <Feather name={a.icona as any} size={14} color={t.onSurface} />
                  <Text style={{ color: t.onSurface, fontWeight: "600", fontSize: 13 }}>{a.et}</Text>
                  <Text style={{ marginLeft: "auto", color: t.onSurfaceTertiary, fontSize: 11 }}>{a.tasto}</Text>
                </Pressable>
              ))}
            </View>
          </Scheda>
        </View>
      </View>
    </ScrollView>
  );
}

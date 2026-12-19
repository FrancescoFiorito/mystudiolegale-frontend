import React from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTheme } from "@/src/ThemeContext";
import { useAuth } from "@/src/AuthContext";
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

// Dashboard per web >= 1024 px: in alto i numeri (pratiche, clienti,
// scadenze), sotto i pulsanti delle azioni rapide, poi scadenze e pratiche
// recenti affiancate.
export default function DashboardWeb({ kpi, onNuovaPratica }: { kpi: Kpi; onNuovaPratica: () => void }) {
  const { t } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [scadenze, setScadenze] = React.useState<any[]>([]);
  const [pratiche, setPratiche] = React.useState<any[]>([]);
  const [clienti, setClienti] = React.useState<any[] | null>(null);

  React.useEffect(() => {
    api.get("/scadenze").then(setScadenze).catch(() => {});
    api.get("/pratiche").then(setPratiche).catch(() => {});
    api.get("/clienti").then((c: any[]) => setClienti(c || [])).catch(() => {});
  }, []);

  const oggi = ISO(new Date());
  const aperte = scadenze.filter((s) => !s.completata && s.data >= oggi).sort((a, b) => (a.data + chiaveOrdinamentoOra(a.ora)).localeCompare(b.data + chiaveOrdinamentoOra(b.ora)));
  const imminenti = aperte.slice(0, 6);
  const recenti = [...pratiche].sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || ""))).slice(0, 6);
  const dataEstesa = new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(/^\w/, (c) => c.toUpperCase());
  const saluto = new Date().getHours() < 13 ? "Buongiorno" : new Date().getHours() < 18 ? "Buon pomeriggio" : "Buonasera";
  const vaiCal = (view: string, day?: string) => router.push({ pathname: "/(app)/calendario", params: { view, ...(day ? { day } : {}), _t: String(Date.now()) } });
  const vaiPratiche = (stato?: string) => router.push({ pathname: "/(app)/archivio", params: { tab: "pratiche", ...(stato ? { stato } : {}), _t: String(Date.now()) } });

  const Riga = ({ children, ultima }: { children: React.ReactNode; ultima?: boolean }) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: ultima ? 0 : 1, borderBottomColor: t.divider }}>{children}</View>
  );

  const numeri = [
    { id: "stat-pratiche", icona: "folder", valore: kpi.pratiche_aperte, etichetta: kpi.pratiche_aperte === 1 ? "Pratica aperta" : "Pratiche aperte", sotto: `${kpi.pratiche_chiuse} ${kpi.pratiche_chiuse === 1 ? "chiusa" : "chiuse"}`, onPress: () => vaiPratiche("Aperta") },
    { id: "stat-clienti", icona: "users", valore: clienti ? clienti.length : "—", etichetta: clienti?.length === 1 ? "Cliente" : "Clienti", sotto: "in anagrafica", onPress: () => router.push({ pathname: "/(app)/clienti", params: { _t: String(Date.now()) } }) },
    { id: "stat-scadenze", icona: "clock", valore: kpi.scadenze_settimana, etichetta: kpi.scadenze_settimana === 1 ? "Scadenza questa settimana" : "Scadenze questa settimana", sotto: `${kpi.scadenze_oggi} oggi`, onPress: () => vaiCal("Settimana") },
  ];
  const azioni = [
    { id: "nuova-pratica-btn", icona: "folder-plus", et: "Nuova pratica", onPress: onNuovaPratica },
    { id: "azione-clienti", icona: "user-plus", et: "Nuovo cliente", onPress: () => router.push({ pathname: "/(app)/clienti", params: { autoNew: "1", _t: String(Date.now()) } }) },
    { id: "azione-scadenza", icona: "calendar", et: "Nuova scadenza", onPress: () => vaiCal("Mese") },
    { id: "calcolatori-btn", icona: "percent", et: "Calcolatori", onPress: () => router.push({ pathname: "/(app)/calcolatori", params: { _t: String(Date.now()) } }) },
  ];

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 28, gap: 22, maxWidth: 1240, width: "100%", alignSelf: "center" }}>
      <View style={{ gap: 2 }}>
        <Text style={{ color: t.onSurface, fontFamily: FONT.serif, fontSize: 22 }}>{saluto}{user?.nome ? `, ${user.nome}` : ""}.</Text>
        <Text style={{ color: t.onSurfaceTertiary, fontSize: 13 }}>{dataEstesa}</Text>
      </View>

      <View testID="numeri" style={{ flexDirection: "row", gap: 16 }}>
        {numeri.map((n) => (
          <Pressable key={n.id} testID={n.id} accessibilityRole="button" accessibilityLabel={`${n.valore} ${n.etichetta}`} onPress={n.onPress} style={({ hovered }: any) => ({ flex: 1, flexDirection: "row", alignItems: "center", gap: 18, paddingHorizontal: 22, paddingVertical: 20, borderRadius: 14, borderWidth: 1, borderColor: hovered ? t.brand : t.border, backgroundColor: t.surface })}>
            <View style={{ width: 54, height: 54, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: t.brandSecondary }}>
              <Feather name={n.icona as any} size={24} color={t.brand} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: t.onSurface, fontFamily: FONT.serif, fontSize: 34, lineHeight: 38, fontVariant: ["tabular-nums"] }}>{n.valore}</Text>
              <Text numberOfLines={1} style={{ color: t.onSurface, fontWeight: "700", fontSize: 14 }}>{n.etichetta}</Text>
              <Text numberOfLines={1} style={{ color: t.onSurfaceTertiary, fontSize: 12, marginTop: 1 }}>{n.sotto}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <View testID="azioni-rapide" style={{ flexDirection: "row", gap: 16 }}>
        {azioni.map((a, i) => (
          <Pressable key={a.id} testID={a.id} accessibilityRole="button" accessibilityLabel={a.et} onPress={a.onPress} style={({ hovered }: any) => ({ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, height: 54, borderRadius: 12, borderWidth: i === 0 ? 0 : 1, borderColor: hovered ? t.brand : t.borderStrong, backgroundColor: i === 0 ? t.brand : t.surface, opacity: hovered && i === 0 ? 0.9 : 1 })}>
            <Feather name={a.icona as any} size={19} color={i === 0 ? t.onBrand : t.brand} />
            <Text style={{ color: i === 0 ? t.onBrand : t.onSurface, fontWeight: "700", fontSize: 14.5 }}>{a.et}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{ flexDirection: "row", gap: 18, alignItems: "flex-start" }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Scheda testID="scheda-scadenze" icona="clock" titolo="Scadenze" badge={kpi.scadenze_oggi > 0 ? <Chip testo={`${kpi.scadenze_oggi} oggi`} tono="err" /> : null} link="Calendario" onLink={() => vaiCal("Settimana")}>
            {imminenti.length === 0 ? <Text style={{ color: t.onSurfaceTertiary, fontStyle: "italic", padding: 16 }}>Nessuna scadenza in programma</Text> : imminenti.map((s, i) => {
              const n = giorniA(s.data);
              return (
                <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={s.titolo} onPress={() => vaiCal("Mese", s.data)}>
                  <Riga ultima={i === imminenti.length - 1}>
                    <View style={{ width: 58 }}>
                      <Text style={{ color: t.onSurface, fontWeight: "700", fontSize: 13, fontVariant: ["tabular-nums"] }}>{etichettaGiorno(s.data)}</Text>
                      {s.ora ? <Text style={{ color: t.onSurfaceTertiary, fontSize: 11, fontVariant: ["tabular-nums"] }}>{formatOra(s.ora)}</Text> : null}
                    </View>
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
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Scheda testID="scheda-pratiche-recenti" icona="folder" titolo="Pratiche recenti" link="Tutte le pratiche" onLink={() => vaiPratiche()}>
            {recenti.length === 0 ? <Text style={{ color: t.onSurfaceTertiary, fontStyle: "italic", padding: 16 }}>Nessuna pratica</Text> : recenti.map((p, i) => (
              <Pressable key={p.id} testID={`dash-pratica-${p.id}`} accessibilityRole="button" accessibilityLabel={p.oggetto} onPress={() => router.push({ pathname: "/(app)/pratica/[id]", params: { id: p.id } })}>
                <Riga ultima={i === recenti.length - 1}>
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
      </View>

    </ScrollView>
  );
}

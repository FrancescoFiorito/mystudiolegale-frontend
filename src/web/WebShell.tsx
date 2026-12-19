import React from "react";
import { Platform, View } from "react-native";
import { useRouter, usePathname, useGlobalSearchParams } from "expo-router";
import { useTheme } from "@/src/ThemeContext";
import { useAuth } from "@/src/AuthContext";
import { api } from "@/src/api";
import { useIsWide, useMenuCompatto } from "./useIsWide";
import { VOCI_MENU, voceAttiva, titoloPagina } from "./voci";
import SidebarNav from "./SidebarNav";
import TopBar, { AzionePrimaria } from "./TopBar";
import CommandPalette from "./CommandPalette";

function staScrivendo(e: KeyboardEvent): boolean {
  const el = e.target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

// Guscio del layout desktop (solo web, larghezza >= 1024 px): menù laterale
// fisso + intestazione con ricerca globale al posto della tab bar. Sul nativo
// e sotto la soglia restituisce i figli cosi' come sono.
export default function WebShell({ children }: { children: React.ReactNode }) {
  if (Platform.OS !== "web") return <>{children}</>;
  return <WebShellWeb>{children}</WebShellWeb>;
}

function WebShellWeb({ children }: { children: React.ReactNode }) {
  const wide = useIsWide();
  const compatto = useMenuCompatto();
  const { t } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const params = useGlobalSearchParams<{ tab?: string; view?: string }>();
  const [paletteAperta, setPaletteAperta] = React.useState(false);
  const [badge, setBadge] = React.useState<{ pratiche?: number; scadenze?: number }>({});

  React.useEffect(() => {
    if (!wide) return;
    let annullato = false;
    api.get<any>("/dashboard").then((d) => {
      if (!annullato) setBadge({ pratiche: d?.pratiche_aperte || undefined, scadenze: d?.scadenze_settimana || undefined });
    }).catch(() => {});
    return () => { annullato = true; };
  }, [wide, pathname]);

  const vai = React.useCallback((chiave: string) => {
    if (chiave === "profilo") { router.push("/(app)/profilo"); return; }
    const v = VOCI_MENU.find((x) => x.chiave === chiave);
    if (!v) return;
    // _t nuovo a ogni click: le schermate delle tab restano montate e lo usano per capire che e' un nuovo ingresso.
    const href: any = typeof v.href === "string" ? v.href : { ...v.href, params: { ...(v.href as any).params, _t: String(Date.now()) } };
    router.push(href);
  }, [router]);

  const nuovaPratica = React.useCallback(() => router.push({ pathname: "/(app)/dashboard", params: { nuova: "1", _t: String(Date.now()) } }), [router]);
  const nuovoCliente = React.useCallback(() => router.push({ pathname: "/(app)/clienti", params: { autoNew: "1", _t: String(Date.now()) } }), [router]);

  // Scorciatoie da tastiera: Ctrl/Cmd+K ricerca, "G" poi lettera per navigare,
  // N / C per nuova pratica / nuovo cliente. Ignorate mentre si scrive in un campo.
  React.useEffect(() => {
    if (!wide) return;
    let attesaG = 0;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteAperta((a) => !a);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || staScrivendo(e)) return;
      const k = e.key.toLowerCase();
      if (attesaG && Date.now() - attesaG < 1500) {
        attesaG = 0;
        const v = VOCI_MENU.find((x) => x.tasto?.toLowerCase() === k);
        if (v) { e.preventDefault(); vai(v.chiave); }
        return;
      }
      if (k === "g") { attesaG = Date.now(); return; }
      if (k === "n") { e.preventDefault(); nuovaPratica(); }
      else if (k === "c") { e.preventDefault(); nuovoCliente(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [wide, vai, nuovaPratica, nuovoCliente]);

  if (!wide) return <>{children}</>;

  const attiva = voceAttiva(pathname, params);
  let azione: AzionePrimaria | null = null;
  if (attiva === "dashboard" || attiva === "pratiche") azione = { etichetta: "Nuova pratica", testID: "azione-nuova-pratica", onPress: nuovaPratica };
  else if (attiva === "clienti") azione = { etichetta: "Nuovo cliente", testID: "azione-nuovo-cliente", onPress: nuovoCliente };

  return (
    <View style={{ flex: 1, flexDirection: "row", backgroundColor: t.surfaceSecondary }}>
      <SidebarNav attiva={attiva} compatto={compatto} badge={badge} onVai={vai} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <TopBar titolo={titoloPagina(pathname)} studio={user?.studio} onCerca={() => setPaletteAperta(true)} onNotifiche={() => router.push("/(app)/notifiche")} azione={azione} />
        <View style={{ flex: 1, minHeight: 0 }}>{children}</View>
      </View>
      <CommandPalette aperta={paletteAperta} onChiudi={() => setPaletteAperta(false)} />
    </View>
  );
}

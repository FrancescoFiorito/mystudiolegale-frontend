import React from "react";
import { Text } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useTheme } from "@/src/ThemeContext";
import { api } from "@/src/api";
import { nomeCliente, inizialiCliente } from "@/src/utils/cliente";
import ClienteDettaglio from "@/src/components/ClienteDettaglio";
import ListaDettaglio, { RigaElenco } from "./ListaDettaglio";

// Vista Clienti per web >= 1024 px: elenco a sinistra, scheda a destra.
// `versione` si incrementa quando chi la ospita ha creato un cliente.
export default function ClientiWeb({ idIniziale, versione = 0 }: { idIniziale?: string; versione?: number }) {
  const router = useRouter();
  const { t } = useTheme();
  const [items, setItems] = React.useState<any[] | null>(null);
  const [q, setQ] = React.useState("");
  const [sel, setSel] = React.useState<string | undefined>(idIniziale);

  React.useEffect(() => { if (idIniziale) setSel(idIniziale); }, [idIniziale]);

  const carica = React.useCallback(() => { api.get("/clienti").then(setItems).catch(() => setItems((i) => i ?? [])); }, []);
  useFocusEffect(React.useCallback(() => { carica(); }, [carica]));
  React.useEffect(() => { if (versione) carica(); }, [versione, carica]);

  const filtrati = React.useMemo(() => {
    const n = q.trim().toLowerCase();
    return (items || []).filter((c) => !n || [nomeCliente(c), c.email, c.telefono, c.codice_fiscale, c.partita_iva].some((x) => String(x ?? "").toLowerCase().includes(n)));
  }, [items, q]);

  React.useEffect(() => {
    if (!items) return;
    if (!sel || !items.some((c) => c.id === sel)) setSel(filtrati[0]?.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, filtrati.length]);

  return (
    <ListaDettaglio
      azione={{ etichetta: "Nuovo cliente", testID: "azione-nuovo-cliente", onPress: () => router.push({ pathname: "/(app)/clienti", params: { autoNew: "1", _t: String(Date.now()) } }) }}
      q={q} onQ={setQ} placeholder="Cerca cliente…" searchTestID="clienti-search"
      caricamento={!items} vuoto="Nessun cliente"
      righe={filtrati.map((c) => (
        <RigaElenco
          key={c.id} testID={`cliente-${c.id}`} selezionata={c.id === sel} onPress={() => setSel(c.id)}
          icona={<Text style={{ color: t.brand, fontWeight: "700", fontSize: 12 }}>{inizialiCliente(c)}</Text>}
          titolo={nomeCliente(c)}
          sotto={c.email || c.telefono || undefined}
          meta={<Text style={{ color: t.onSurfaceTertiary, fontSize: 11.5 }}>{c.tipo === "azienda" ? "Azienda" : "Persona fisica"}</Text>}
        />
      ))}
      dettaglio={sel ? <ClienteDettaglio key={sel} id={sel} embedded onEliminato={() => { setSel(undefined); carica(); }} /> : null}
      vuotoDettaglio="Seleziona un cliente"
    />
  );
}

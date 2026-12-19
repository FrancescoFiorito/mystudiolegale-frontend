import React from "react";
import { View, Text } from "react-native";
import { useTheme } from "@/src/ThemeContext";

export type ColonnaTabella<T> = {
  chiave: string;
  titolo: string;
  /** flex della colonna (default 1) */
  flex?: number;
  /** larghezza fissa, al posto di flex */
  larghezza?: number;
  allineamento?: "flex-start" | "center" | "flex-end";
  render: (riga: T) => React.ReactNode;
};

// Tabella del layout desktop: intestazione con titoli in maiuscoletto e righe
// separate da una linea sottile, dentro un riquadro con bordo.
export default function TabellaWeb<T>({ colonne, righe, chiaveRiga, vuoto, testID }: {
  colonne: ColonnaTabella<T>[]; righe: T[]; chiaveRiga: (r: T) => string; vuoto?: string; testID?: string;
}) {
  const { t } = useTheme();
  const cella = (c: ColonnaTabella<T>) => ({
    ...(c.larghezza ? { width: c.larghezza } : { flex: c.flex ?? 1 }),
    minWidth: 0,
    alignItems: c.allineamento ?? ("flex-start" as const),
    justifyContent: "center" as const,
  });
  return (
    <View testID={testID} style={{ backgroundColor: t.surface, borderWidth: 1, borderColor: t.border, borderRadius: 12, overflow: "hidden" }}>
      <View style={{ flexDirection: "row", gap: 16, paddingHorizontal: 18, paddingVertical: 10, backgroundColor: t.surfaceSecondary, borderBottomWidth: 1, borderBottomColor: t.border }}>
        {colonne.map((c) => (
          <View key={c.chiave} style={cella(c)}>
            <Text style={{ color: t.onSurfaceTertiary, fontSize: 11, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase" }}>{c.titolo}</Text>
          </View>
        ))}
      </View>
      {righe.length === 0 && vuoto ? (
        <Text style={{ color: t.onSurfaceTertiary, fontStyle: "italic", textAlign: "center", padding: 28 }}>{vuoto}</Text>
      ) : righe.map((r, i) => (
        <View key={chiaveRiga(r)} style={{ flexDirection: "row", gap: 16, paddingHorizontal: 18, paddingVertical: 12, alignItems: "center", borderBottomWidth: i === righe.length - 1 ? 0 : 1, borderBottomColor: t.divider }}>
          {colonne.map((c) => (
            <View key={c.chiave} style={cella(c)}>{c.render(r)}</View>
          ))}
        </View>
      ))}
    </View>
  );
}

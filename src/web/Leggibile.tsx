import React from "react";
import { View } from "react-native";
import { useIsWide } from "./useIsWide";

// Contenuto a larghezza leggibile, centrato (solo layout desktop). Sul telefono
// e sotto i 1024 px non aggiunge nulla: restituisce i figli cosi' come sono.
export default function Leggibile({ max = 880, children }: { max?: number; children: React.ReactNode }) {
  const wide = useIsWide();
  if (!wide) return <>{children}</>;
  return <View style={{ width: "100%", maxWidth: max, alignSelf: "center" }}>{children}</View>;
}

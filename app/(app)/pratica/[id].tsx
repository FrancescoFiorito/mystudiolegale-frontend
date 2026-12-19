import React from "react";
import { useLocalSearchParams } from "expo-router";
import PraticaDettaglio from "@/src/components/PraticaDettaglio";
import PraticheWeb from "@/src/web/PraticheWeb";
import { useIsWide } from "@/src/web/useIsWide";

// Telefono: dettaglio a pagina intera. Web >= 1024 px: elenco + dettaglio affiancati.
export default function PraticaDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const wide = useIsWide();
  if (wide) return <PraticheWeb idIniziale={id} />;
  return <PraticaDettaglio id={id} />;
}

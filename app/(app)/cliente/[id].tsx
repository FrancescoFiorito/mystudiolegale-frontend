import React from "react";
import { useLocalSearchParams } from "expo-router";
import ClienteDettaglio from "@/src/components/ClienteDettaglio";
import ClientiWeb from "@/src/web/ClientiWeb";
import { useIsWide } from "@/src/web/useIsWide";

// Telefono: dettaglio a pagina intera. Web >= 1024 px: elenco + dettaglio affiancati.
export default function ClienteRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const wide = useIsWide();
  if (wide) return <ClientiWeb idIniziale={id} />;
  return <ClienteDettaglio id={id} />;
}

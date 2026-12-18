import React from "react";
import CampoWeb from "@/src/components/campoWeb";

// Versione web di MeseAnnoInput: <input type="month">. value/onChange usano
// il formato "AAAA-MM", come la versione nativa.
export default function MeseAnnoInput({
  value, onChange, testID, accessibilityLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  testID?: string;
  accessibilityLabel?: string;
}) {
  return <CampoWeb tipo="month" value={value} onChange={onChange} testID={testID} accessibilityLabel={accessibilityLabel ?? "Mese e anno"} />;
}

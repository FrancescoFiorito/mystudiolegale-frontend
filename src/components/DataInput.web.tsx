import React from "react";
import CampoWeb from "@/src/components/campoWeb";

// Versione web di DataInput: <input type="date"> del browser. value/onChange
// usano sempre l'ISO yyyy-mm-dd, come la versione nativa (e il backend).
export default function DataInput({
  value, onChange, testID, accessibilityLabel, placeholder = "Seleziona data",
}: {
  value: string;
  onChange: (iso: string) => void;
  testID?: string;
  placeholder?: string;
  accessibilityLabel?: string;
}) {
  return <CampoWeb tipo="date" value={value} onChange={onChange} testID={testID} accessibilityLabel={accessibilityLabel ?? placeholder} />;
}

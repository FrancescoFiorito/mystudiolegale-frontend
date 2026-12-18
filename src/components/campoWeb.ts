// Campo <input> nativo del browser (date / month / time) per la versione web.
import React from "react";
import { useTheme } from "@/src/ThemeContext";
import { SPACING, RADIUS } from "@/src/theme";

type Props = {
  tipo: "date" | "month" | "time";
  value: string;
  onChange: (v: string) => void;
  testID?: string;
  accessibilityLabel?: string;
  min?: string;
  max?: string;
};

export default function CampoWeb({ tipo, value, onChange, testID, accessibilityLabel, min, max }: Props) {
  const { t } = useTheme();
  return React.createElement("input", {
    type: tipo,
    value: value || "",
    min, max,
    "data-testid": testID,
    "aria-label": accessibilityLabel,
    onChange: (e: any) => onChange(e.target.value),
    style: {
      boxSizing: "border-box",
      width: "100%",
      border: `1px solid ${t.border}`,
      borderRadius: RADIUS.md,
      padding: `${SPACING.md}px`,
      backgroundColor: t.surfaceSecondary,
      color: t.onSurface,
      colorScheme: (t.mode as string) === "dark" ? "dark" : "light",
      fontSize: 14,
      fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif",
      fontVariantNumeric: "tabular-nums",
      outline: "none",
    },
  });
}

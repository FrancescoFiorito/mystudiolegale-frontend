import React from "react";

// Mostra un suggerimento (es. la scorciatoia da tastiera) solo quando il mouse
// resta fermo sopra l'elemento per un po'. Restituisce lo stato e i gestori
// onHoverIn / onHoverOut da passare a un Pressable.
export function useHoverRitardato(ritardoMs = 1500) {
  const [visibile, setVisibile] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const annulla = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  React.useEffect(() => annulla, []);
  const onHoverIn = React.useCallback(() => { annulla(); timer.current = setTimeout(() => setVisibile(true), ritardoMs); }, [ritardoMs]);
  const onHoverOut = React.useCallback(() => { annulla(); setVisibile(false); }, []);
  return { visibile, onHoverIn, onHoverOut };
}

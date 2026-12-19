import React from "react";

// Sposta i figli su <body>: un `position: fixed` dentro un antenato con
// `transform` (le schermate delle tab) resterebbe relativo a quell'antenato
// invece che alla finestra. Serve alle finestre di dialogo (solo web).
export default function Portale({ children }: { children: React.ReactNode }) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createPortal } = require("react-dom") as { createPortal: (c: React.ReactNode, el: Element) => React.ReactPortal };
  if (typeof document === "undefined") return <>{children}</>;
  return createPortal(children, document.body);
}

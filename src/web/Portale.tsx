import React from "react";

// Sul nativo non serve: i figli restano dove sono.
export default function Portale({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

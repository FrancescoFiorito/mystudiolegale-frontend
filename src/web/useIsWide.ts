import { Platform, useWindowDimensions } from "react-native";

// Soglia del layout "desktop" (solo web). Sotto questa larghezza l'app resta
// identica a quella per telefono: tab in basso, schermate a pagina intera.
export const SOGLIA_LARGO = 1024;
// Tra SOGLIA_LARGO e questa larghezza il menù laterale si riduce alle sole icone.
export const SOGLIA_MENU_COMPLETO = 1280;

export function useIsWide(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === "web" && width >= SOGLIA_LARGO;
}

export function useMenuCompatto(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === "web" && width >= SOGLIA_LARGO && width < SOGLIA_MENU_COMPLETO;
}

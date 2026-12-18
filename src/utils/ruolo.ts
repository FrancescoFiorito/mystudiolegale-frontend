import { Platform } from "react-native";

// accessibilityRole di un Pressable che contiene a sua volta altri pulsanti.
// Sul web "button" diventa un vero <button> HTML, e un <button> dentro un
// <button> non e' valido (avviso React, comportamento imprevedibile): li' il
// contenitore resta un semplice elemento cliccabile. Sul nativo e' "button"
// come prima.
export const ruoloContenitore = Platform.OS === "web" ? undefined : ("button" as const);

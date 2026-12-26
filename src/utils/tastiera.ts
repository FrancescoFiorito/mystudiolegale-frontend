import { Keyboard, Platform } from "react-native";

// Chiude la tastiera quando si apre un selettore (data, mese, elenco): su iPhone il tastierino
// numerico non ha il tasto Fine e resterebbe sopra il selettore. Sul web non serve, e toglierebbe
// il focus al pulsante appena premuto.
export function chiudiTastiera() {
  if (Platform.OS !== "web") Keyboard.dismiss();
}

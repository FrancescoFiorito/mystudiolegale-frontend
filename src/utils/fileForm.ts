import { Platform } from "react-native";
import type { DocumentPickerAsset } from "expo-document-picker";

// Aggiunge a un FormData il file scelto con il selettore documenti.
// Nativo: oggetto { uri, name, type } (forma speciale di React Native).
// Web: l'oggetto non e' valido, serve il File/Blob vero del browser.
export async function aggiungiFile(form: FormData, campo: string, file: DocumentPickerAsset, nomeDefault = "documento") {
  const nome = file.name || nomeDefault;
  const tipo = file.mimeType || "application/octet-stream";
  if (Platform.OS === "web") {
    const blob: Blob = file.file ?? (await (await fetch(file.uri)).blob());
    form.append(campo, blob, nome);
    return;
  }
  // @ts-ignore - forma del file in FormData di React Native
  form.append(campo, { uri: file.uri, name: nome, type: tipo });
}

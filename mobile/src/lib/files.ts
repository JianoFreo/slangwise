import { Platform } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

export interface PickedText { name: string; size: number; text: string }

/** Let the person choose one file and read it as text. Resolves null when they cancel. */
export async function pickTextFile(maxBytes: number): Promise<PickedText | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ["text/csv", "text/comma-separated-values", "application/json", "text/plain", "*/*"], copyToCacheDirectory: true });
  if (r.canceled || !r.assets?.[0]) return null;
  const a = r.assets[0];
  const size = a.size ?? 0;
  if (size > maxBytes) return { name: a.name, size, text: "" };
  const text = Platform.OS === "web" && a.file ? await a.file.text() : await new File(a.uri).text();
  return { name: a.name, size: size || text.length, text };
}

/** Save text as a file and hand it to the share sheet (a normal download on web). */
export async function shareTextFile(text: string, name: string, mimeType: string) {
  if (Platform.OS === "web") {
    const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
}

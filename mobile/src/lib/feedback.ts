import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import { storage } from "./storage";

/** The web app plays sound effects (frontend/src/lib/sfx.ts); the app answers with haptics instead. */
export type Cue = "correct" | "wrong" | "complete" | "fail" | "badge" | "send" | "receive" | "vote";

let enabled = true;
void storage.get("sw.haptics").then((v) => { if (v === "off") enabled = false; });
export const hapticsEnabled = () => enabled;
export function setHapticsEnabled(on: boolean) {
  enabled = on;
  void storage.set("sw.haptics", on ? "on" : "off");
}

export function play(cue: Cue) {
  if (!enabled || Platform.OS === "web") return;
  const run = async () => {
    switch (cue) {
      case "correct": case "complete": case "badge":
        return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      case "wrong": case "fail":
        return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      case "vote": case "send":
        return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      case "receive":
        return Haptics.selectionAsync();
    }
  };
  run().catch(() => {});
}

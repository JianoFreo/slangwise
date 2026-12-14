import Constants from "expo-constants";
import { Platform } from "react-native";

const BACKEND_PORT = 5000;

/**
 * Where the Slangwise API lives.
 * 1. EXPO_PUBLIC_API_BASE_URL (set it in mobile/.env for production, e.g. https://slangwise.onrender.com)
 * 2. In development: the PC running the Expo dev server, on the backend's port, so a phone on the same
 *    Wi-Fi reaches `npm run dev` in backend/ without any setup.
 */
function resolveApiBase(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, "");

  if (Platform.OS === "web") return `http://localhost:${BACKEND_PORT}`;

  // e.g. "192.168.1.20:8081" when running through Expo Go / a dev build
  const hostUri = Constants.expoConfig?.hostUri;
  const host = hostUri?.split(":")[0];
  if (host) return `http://${host}:${BACKEND_PORT}`;

  // Android emulator reaches the host machine on 10.0.2.2
  return Platform.OS === "android" ? `http://10.0.2.2:${BACKEND_PORT}` : `http://localhost:${BACKEND_PORT}`;
}

export const API_BASE = resolveApiBase();

/** Public web app, used for links that only exist on the website (privacy policy). */
export const WEB_BASE = (process.env.EXPO_PUBLIC_WEB_BASE_URL?.trim() || "https://slangwise.jianofreo.com").replace(/\/$/, "");

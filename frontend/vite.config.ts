import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// VITE_BASE_PATH="/slangwise/" when the app is served under another site's path (e.g. jianofreo.com/slangwise).
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), "VITE_"), ...process.env };
  return {
    base: env.VITE_BASE_PATH || "/",
    plugins: [react(), tailwindcss()],
    server: { proxy: { "/api": "http://localhost:5000" } }, // always local, never prod
  };
});

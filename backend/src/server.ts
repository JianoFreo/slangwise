import { ENV } from "./config/env.js";
import { connectDb, pool, syncSchema } from "./config/db.js";
import { buildApp } from "./app.js";
import { scheduleEmbedding } from "./services/ai/embeddings.js";
import { warmUpLocalModel } from "./services/ai/client.js";
import { warmUpSapinsapin } from "./services/sapinsapinTts.js";
import { startTtsService, stopTtsService } from "./services/ttsService.js";

await connectDb();
await syncSchema();
const server = buildApp().listen(ENV.PORT, () => {
  console.log(`Slangwise listening on ${ENV.PORT}`);
  console.log(ENV.AI_PROVIDER === "ollama" ? `AI: local Ollama (${ENV.OLLAMA_MODEL}) at ${ENV.OLLAMA_URL}` : `AI: Claude (${ENV.AI_MODEL})`);
  void startTtsService(); // Filipino voice (tts/server.py) runs alongside the backend
  if (ENV.SAPINSAPIN_TTS) warmUpSapinsapin(); // download/load the SapinSapin voice in the background
  void warmUpLocalModel().then(() => scheduleEmbedding()); // preload chat model, then backfill vectors for any approved entries that lack one
});

const shutdown = () => {
  stopTtsService();
  server.close(async () => {
    await pool.end().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 10_000).unref();
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

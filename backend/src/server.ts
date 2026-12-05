import { ENV } from "./config/env.js";
import { connectDb, pool } from "./config/db.js";
import { buildApp } from "./app.js";

await connectDb();
const server = buildApp().listen(ENV.PORT, () => console.log(`Slangwise listening on ${ENV.PORT}`));

const shutdown = () => {
  server.close(async () => {
    await pool.end().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 10_000).unref();
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

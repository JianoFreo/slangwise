import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { ENV } from "./config/env.js";
import authRouter from "./routes/auth.route.js";
import adminRouter from "./routes/admin.route.js";
import contributorRouter from "./routes/contributor.route.js";
import learnerRouter from "./routes/learner.route.js";
import publicRouter from "./routes/public.route.js";
import { certPageHtml } from "./controllers/public/certPage.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url)); // backend/src or backend/dist
const frontendDist = path.resolve(__dirname, "../../frontend/dist");

export function buildApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(cors({ origin: ENV.CORS_ORIGIN.length ? ENV.CORS_ORIGIN : false }));
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => res.json({ ok: true, app: "slangwise" }));
  app.use("/api/public", publicRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/contributor", contributorRouter);
  app.use("/api/learner", learnerRouter);
  app.use("/api", (_req, res) => res.status(404).json({ message: "Not found" }));

  // Public certificate page: server-injected Open Graph tags, then the SPA renders the card
  app.get("/cert/:id", async (req, res, next) => {
    const indexPath = path.join(frontendDist, "index.html");
    if (!fs.existsSync(indexPath)) return next();
    res.type("html").send(await certPageHtml(fs.readFileSync(indexPath, "utf8"), req.params.id, `${req.protocol}://${req.get("host")}`));
  });

  app.use(express.static(frontendDist));
  app.use((req, res, next) => {
    if (req.method !== "GET") return next();
    const indexPath = path.join(frontendDist, "index.html");
    if (!fs.existsSync(indexPath)) return res.status(404).send("Frontend not built");
    res.sendFile(indexPath);
  });

  app.use((err: Error & { status?: number; type?: string }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON body" });
    if (err.status && err.status < 500) return res.status(err.status).json({ message: err.message });
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  });
  return app;
}

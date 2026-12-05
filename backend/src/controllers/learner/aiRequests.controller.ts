import type { Request, Response } from "express";
import { sql } from "../../config/db.js";
import { parseOr400 } from "../../utils/validate.js";
import { AiError } from "../../services/ai/client.js";
import { translate, laugh } from "../../services/ai/translate.js";
import { detect } from "../../services/ai/detect.js";
import { normalize } from "../../services/ai/normalize.js";
import { TranslateSchema, DetectSchema, NormalizeSchema, LaughSchema, type Translate, type Detect, type Normalize, type Laugh } from "./dto/ai.dto.js";

/** Maps AI failures to friendly JSON errors; anything else goes to the global error handler. */
export async function aiErrors<T>(res: Response, fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AiError) { res.status(e.status).json({ message: e.message }); return undefined; }
    throw e;
  }
}

async function liveLanguage(code: string, res: Response) {
  const [l] = await sql`SELECT status FROM languages WHERE language_code = ${code}`;
  if (!l) { res.status(400).json({ message: "Unknown language" }); return false; }
  return true;
}

export async function translateHandler(req: Request<{}, Translate.response | Translate.error, Translate.body>, res: Response<Translate.response | Translate.error>) {
  const b = parseOr400(TranslateSchema, req.body, res);
  if (!b || !(await liveLanguage(b.target_language, res))) return;
  const out = await aiErrors(res, () => translate(req.user!.user_id, b));
  if (out) res.json({ translation: out.translation, alternatives: out.alternatives, notes: out.notes, examples_used: out.examples_used, sources: out.sources });
}

export async function detectHandler(req: Request<{}, Detect.response | Detect.error, Detect.body>, res: Response<Detect.response | Detect.error>) {
  const b = parseOr400(DetectSchema, req.body, res);
  if (!b || !(await liveLanguage(b.language_code, res))) return;
  const out = await aiErrors(res, () => detect(req.user!.user_id, b));
  if (out) res.json(out);
}

export async function normalizeHandler(req: Request<{}, Normalize.response | Normalize.error, Normalize.body>, res: Response<Normalize.response | Normalize.error>) {
  const b = parseOr400(NormalizeSchema, req.body, res);
  if (!b) return;
  const out = await aiErrors(res, () => normalize(req.user!.user_id, b));
  if (out) res.json(out);
}

export async function laughHandler(req: Request<{}, Laugh.response | Laugh.error, Laugh.body>, res: Response<Laugh.response | Laugh.error>) {
  const b = parseOr400(LaughSchema, req.body, res);
  if (!b) return;
  const out = await aiErrors(res, () => laugh(req.user!.user_id, b));
  if (out) res.json(out);
}

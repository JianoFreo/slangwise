import type { Request, Response } from "express";
import { z } from "zod";
import { parseOr400 } from "../../utils/validate.js";
import { synthesize } from "../../services/tts.js";

const TtsSchema = z.object({ text: z.string().trim().min(1).max(400), language_code: z.string().default("tl-taglish") });

export async function speak(req: Request, res: Response) {
  const b = parseOr400(TtsSchema, req.body, res);
  if (!b) return;
  const audio = await synthesize(b.text, b.language_code);
  if (!audio) return res.status(503).json({ message: "Voice service is offline" });
  res.setHeader("Cache-Control", "private, max-age=86400");
  res.type(audio.type).send(audio.data);
}

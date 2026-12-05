import type { Response } from "express";
import type { z } from "zod";

/** Parse with zod; on failure send 400 and return null. */
export function parseOr400<T extends z.ZodType>(schema: T, data: unknown, res: Response): z.infer<T> | null {
  const r = schema.safeParse(data ?? {});
  if (!r.success) {
    res.status(400).json({
      message: "Invalid request",
      issues: r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
    return null;
  }
  return r.data;
}

/** Keeps only keys the client actually sent (zod 4 applies .default() inside .partial(), which would reset omitted fields). */
export function sentKeysOnly<T extends Record<string, unknown>>(parsed: T, raw: unknown): T {
  if (!raw || typeof raw !== "object") return parsed;
  return Object.fromEntries(Object.entries(parsed).filter(([k]) => k in (raw as object))) as T;
}

/** parseOr400 for PATCH bodies: validates, then drops anything the client did not send. */
export function parsePatchOr400<T extends z.ZodType>(schema: T, data: unknown, res: Response): z.infer<T> | null {
  const r = parseOr400(schema, data, res);
  return r === null ? null : sentKeysOnly(r as Record<string, unknown>, data) as z.infer<T>;
}

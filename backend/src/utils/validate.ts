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

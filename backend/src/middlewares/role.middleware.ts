import type { Request, Response, NextFunction } from "express";

type Role = "admin" | "contributor" | "learner";

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, res: Response, next: NextFunction) =>
    req.user && roles.includes(req.user.role)
      ? next()
      : res.status(403).json({ message: "Forbidden" });

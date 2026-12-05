import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();
router.use(authMiddleware, requireRole('learner', 'contributor', 'admin'));
export default router;

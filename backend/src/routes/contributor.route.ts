import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import * as get from "../controllers/contributor/getRequests.controller.js";

const router = Router();
router.use(authMiddleware, requireRole("contributor", "admin"));
router.get("/entries", get.getEntries);
export default router;

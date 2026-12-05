import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import * as get from "../controllers/contributor/getRequests.controller.js";
import * as post from "../controllers/contributor/postRequests.controller.js";
import * as upd from "../controllers/contributor/updateRequests.controller.js";

const router = Router();
router.use(authMiddleware, requireRole("contributor", "admin"));

router.get("/entries", get.getEntries);
router.post("/entries", post.createEntry);
router.patch("/entries/:entryId", upd.updateEntry);
router.get("/entries/:entryId/history", get.getEntryHistory);
router.post("/entries/:entryId/review", post.reviewEntry);
router.get("/review-queue", get.getReviewQueue);
router.get("/stats", get.getMyStats);

export default router;

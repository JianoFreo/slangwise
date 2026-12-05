import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { signup, login } from "../controllers/auth/postRequests.controller.js";
import { me } from "../controllers/auth/getRequests.controller.js";

const router = Router();
router.post("/signup", signup);
router.post("/login", login);
router.get("/me", authMiddleware, me);
export default router;

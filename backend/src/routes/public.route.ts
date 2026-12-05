import { Router } from "express";
import { publicLanguages, publicCourses, publicCertificate } from "../controllers/public/getRequests.controller.js";

const router = Router();
router.get("/languages", publicLanguages);
router.get("/courses", publicCourses);
router.get("/cert/:id", publicCertificate);
export default router;

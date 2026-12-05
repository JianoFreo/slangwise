import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import * as get from "../controllers/learner/getRequests.controller.js";
import * as post from "../controllers/learner/postRequests.controller.js";
import * as upd from "../controllers/learner/updateRequests.controller.js";

const router = Router();
router.use(authMiddleware, requireRole("learner", "contributor", "admin"));

router.get("/courses", get.listCatalog);
router.get("/courses/:courseId", get.getCourseMap);
router.post("/courses/:courseId/enroll", post.enroll);
router.get("/enrollments", get.getMyEnrollments);
router.get("/lessons/:lessonId", get.getLesson);
router.post("/lessons/:lessonId/complete", post.completeLessonHandler);
router.post("/exercises/:exerciseId/attempt", post.attemptExercise);
router.post("/suggestions", post.suggestEntry);
router.get("/profile", get.getProfile);
router.patch("/profile", upd.updateProfile);

export default router;

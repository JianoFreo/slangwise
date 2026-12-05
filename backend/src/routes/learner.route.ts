import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import * as get from "../controllers/learner/getRequests.controller.js";
import * as post from "../controllers/learner/postRequests.controller.js";
import * as upd from "../controllers/learner/updateRequests.controller.js";
import * as ai from "../controllers/learner/aiRequests.controller.js";
import * as chat from "../controllers/learner/chatRequests.controller.js";
import * as vote from "../controllers/learner/voteRequests.controller.js";
import * as tts from "../controllers/learner/ttsRequests.controller.js";
import { aiRateLimit } from "../middlewares/aiRateLimit.middleware.js";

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

// AI tools (Translator Studio), daily-limited for learners
router.post("/ai/translate", aiRateLimit, ai.translateHandler);
router.post("/ai/detect", aiRateLimit, ai.detectHandler);
router.post("/ai/normalize", aiRateLimit, ai.normalizeHandler);
router.post("/ai/laugh", aiRateLimit, ai.laughHandler);

// personas + chat (boss fights use lesson_id)
router.get("/personas", chat.listPersonas);
router.get("/chat/sessions", chat.listMySessions);
router.post("/chat/sessions", chat.startSession);
router.get("/chat/:sessionId", chat.getSession);
router.post("/chat/:sessionId/message", aiRateLimit, chat.sendMessage);
router.post("/chat/:sessionId/finish", aiRateLimit, chat.finishSession);

// "Tama ba?" voting (learners weight 1, contributors/admins weight 3)
router.get("/votes/next", vote.nextPair);
router.post("/votes/:pairId", vote.castVote);

router.post("/tts", tts.speak);

export default router;

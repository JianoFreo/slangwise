import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import * as get from "../controllers/admin/getRequests.controller.js";
import * as post from "../controllers/admin/postRequests.controller.js";
import * as upd from "../controllers/admin/updateRequests.controller.js";
import * as del from "../controllers/admin/deleteRequests.controller.js";

const router = Router();
router.use(authMiddleware, requireRole("admin"));

// languages
router.get("/languages", get.listLanguages);
router.patch("/languages/:code", upd.updateLanguage);

// courses / units / lessons / exercises
router.get("/courses", get.listCourses);
router.post("/courses", post.createCourse);
router.get("/courses/:courseId", get.getCourse);
router.patch("/courses/:courseId", upd.updateCourse);
router.patch("/courses/:courseId/status", upd.updateCourseStatus);
router.delete("/courses/:courseId", del.deleteCourse);
router.put("/courses/:courseId/path-courses", upd.setPathCourses);
router.post("/courses/:courseId/units", post.createUnit);
router.put("/courses/:courseId/units/order", upd.reorderUnits);
router.patch("/units/:unitId", upd.updateUnit);
router.delete("/units/:unitId", del.deleteUnit);
router.post("/units/:unitId/lessons", post.createLesson);
router.put("/units/:unitId/lessons/order", upd.reorderLessons);
router.patch("/lessons/:lessonId", upd.updateLesson);
router.patch("/lessons/:lessonId/move", upd.moveLesson);
router.delete("/lessons/:lessonId", del.deleteLesson);
router.post("/lessons/:lessonId/exercises", post.createExercise);
router.put("/lessons/:lessonId/exercises/order", upd.reorderExercises);
router.patch("/exercises/:exerciseId", upd.updateExercise);
router.delete("/exercises/:exerciseId", del.deleteExercise);

// personas (read for boss pickers; full management added with chat)
router.get("/personas", get.listPersonas);
router.post("/personas", post.createPersona);
router.patch("/personas/:personaId", upd.updatePersona);
router.post("/personas/:personaId/sandbox", post.createPersonaSandbox);

export default router;

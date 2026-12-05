import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import * as get from "../controllers/admin/getRequests.controller.js";
import * as post from "../controllers/admin/postRequests.controller.js";
import * as upd from "../controllers/admin/updateRequests.controller.js";
import * as ds from "../controllers/admin/datasetRequests.controller.js";
import * as usr from "../controllers/admin/userRequests.controller.js";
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

// datasets (entry CRUD/review lives in /api/contributor, which admins can use for every language)
router.post("/entries/bulk", ds.bulkUpdateEntries);
router.post("/imports/preview", ds.previewImport);
router.post("/imports", ds.confirmImport);
router.get("/imports", ds.listImports);
router.get("/export", ds.exportEntries);

// "Tama ba?" pairs + results
router.get("/votes", ds.listVoteResults);
router.post("/votes", ds.createVotePair);
router.patch("/votes/:pairId", ds.updateVotePairStatus);
router.post("/votes/:pairId/promote", ds.promoteVotePair);

// users + activity
router.get("/users", usr.listUsers);
router.patch("/users/:userId", usr.updateUser);
router.get("/activity", usr.listActivity);

export default router;

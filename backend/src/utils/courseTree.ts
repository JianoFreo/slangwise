import { sql } from "../config/db.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
export type CourseTreeRow = Row & {
  path_courses: Row[];
  units: (Row & { lessons: (Row & { exercises: Row[] })[] })[];
};

/** Course with units -> lessons -> exercises (full content: admin use only). */
export async function getCourseTree(
  course_id: string,
): Promise<CourseTreeRow | null> {
  const [course] =
    await sql`SELECT c.*, l.name AS language_name, l.status AS language_status
                             FROM courses c JOIN languages l USING (language_code) WHERE c.course_id = ${course_id}`;
  if (!course) return null;
  const units =
    await sql`SELECT * FROM units WHERE course_id = ${course_id} ORDER BY display_order, id`;
  const lessons =
    await sql`SELECT l.* FROM lessons l JOIN units u ON u.unit_id = l.unit_id
                            WHERE u.course_id = ${course_id} ORDER BY l.display_order, l.id`;
  const exercises =
    await sql`SELECT e.* FROM exercises e JOIN lessons l ON l.lesson_id = e.lesson_id
                              JOIN units u ON u.unit_id = l.unit_id WHERE u.course_id = ${course_id}
                              ORDER BY e.display_order, e.id`;
  const path_courses =
    course.course_type === "full_path"
      ? await sql`SELECT c.course_id, c.title, c.cover_emoji, c.status, c.language_code, pc.display_order
                FROM path_courses pc JOIN courses c ON c.course_id = pc.course_id
                WHERE pc.path_course_id = ${course_id} ORDER BY pc.display_order`
      : [];
  return {
    ...course,
    path_courses,
    units: units.map((u) => ({
      ...u,
      lessons: lessons
        .filter((l) => l.unit_id === u.unit_id)
        .map((l) => ({
          ...l,
          exercises: exercises.filter((e) => e.lesson_id === l.lesson_id),
        })),
    })),
  };
}

/** Problems that block publishing. */
export function publishProblems(tree: CourseTreeRow): string[] {
  const p: string[] = [];
  if (tree.course_type === "full_path") {
    if (!tree.path_courses.length)
      p.push("A full path needs at least one course.");
    return p;
  }
  if (!tree.units.length) p.push("Add at least one unit.");
  for (const u of tree.units) {
    if (!u.lessons.length) p.push(`Unit "${u.title}" has no lessons.`);
    for (const l of u.lessons) {
      if (l.is_boss && !l.boss_persona_id)
        p.push(`Boss lesson "${l.title}" needs a persona.`);
      if (!l.is_boss && !l.exercises.length)
        p.push(`Lesson "${l.title}" has no exercises.`);
    }
  }
  return p;
}

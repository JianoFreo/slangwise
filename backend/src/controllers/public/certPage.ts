import { sql } from "../../config/db.js";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Injects Open Graph tags for /cert/:id so shared links show a rich preview. */
export async function certPageHtml(indexHtml: string, certificateId: string, origin: string) {
  let title = "Slangwise certificate";
  let description = "Filipino the way we actually talk.";
  try {
    const [c] = await sql`SELECT c.title, c.final_score, co.title AS course_title, u.display_name
                          FROM certificates c JOIN courses co ON co.course_id = c.course_id
                          JOIN users u ON u.user_id = c.user_id WHERE c.certificate_id = ${certificateId}`;
    if (c) {
      title = `${c.display_name} is ${c.title}`;
      description = `Finished "${c.course_title}" on Slangwise with a Tunog Tao score of ${c.final_score}.`;
    }
  } catch { /* fall back to generic tags */ }
  const tags = [
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${esc(`${origin}/cert/${certificateId}`)}" />`,
    `<meta property="og:site_name" content="Slangwise" />`,
    `<meta name="twitter:card" content="summary" />`,
  ].join("\n    ");
  return indexHtml.replace("</head>", `    ${tags}\n  </head>`).replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`);
}

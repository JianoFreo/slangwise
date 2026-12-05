import bcrypt from "bcryptjs";
import { sql, pool } from "../config/db.js";

const username = process.env.ADMIN_USERNAME;
const password = process.env.ADMIN_PASSWORD;
if (!username || !password)
  throw new Error("Set ADMIN_USERNAME and ADMIN_PASSWORD");
if (password.length < 8)
  throw new Error("ADMIN_PASSWORD must be at least 8 characters");
const email = process.env.ADMIN_EMAIL ?? `${username}@slangwise.local`;

const hash = await bcrypt.hash(password, 10);
const rows =
  await sql`INSERT INTO users (username, email, password_hash, display_name, role)
          VALUES (${username}, ${email}, ${hash}, 'Slangwise Admin', 'admin')
          ON CONFLICT (username) DO NOTHING RETURNING user_id`;
console.log(
  rows.length
    ? `Admin created: ${username} (${rows[0].user_id})`
    : `Admin already exists: ${username}`,
);
await pool.end();

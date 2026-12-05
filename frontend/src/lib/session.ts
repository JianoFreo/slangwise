import type { Role, SafeUser } from "../interface";

export const homeFor = (role: Role) => (role === "admin" ? "/admin" : role === "contributor" ? "/contribute" : "/learn");

export function saveSession(token: string, user: SafeUser, role: Role) {
  sessionStorage.setItem("token", token);
  sessionStorage.setItem("role", role);
  sessionStorage.setItem("user", JSON.stringify(user));
}
export function currentUser(): SafeUser | null {
  try { return JSON.parse(sessionStorage.getItem("user") ?? "null"); } catch { return null; }
}
export function updateStoredUser(patch: Partial<SafeUser>) {
  const u = currentUser();
  if (u) sessionStorage.setItem("user", JSON.stringify({ ...u, ...patch }));
}
export function logout() {
  sessionStorage.clear();
  window.location.assign("/login");
}

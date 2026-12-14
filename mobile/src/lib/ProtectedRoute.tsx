import type { ReactNode } from "react";
import { Redirect } from "expo-router";
import type { Role } from "@/interface";
import { homeFor, useSession } from "./session";

/** Same guard as frontend/src/lib/ProtectedRoute.tsx: signed out goes to login, a wrong role goes to its own area. */
export default function ProtectedRoute({ allowedRoles, children }: { allowedRoles: Role[]; children: ReactNode }) {
  const { token, role } = useSession();
  if (!token || !role) return <Redirect href="/login" />;
  if (!allowedRoles.includes(role)) return <Redirect href={homeFor(role)} />;
  return <>{children}</>;
}

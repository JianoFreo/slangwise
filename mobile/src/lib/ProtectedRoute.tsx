import type { ReactNode } from "react";
import { Redirect } from "expo-router";
import type { Role } from "@/interface";
import { homeFor, useSession } from "@/lib/session";

/** Route guard (the web ProtectedRoute): signed out goes to login, the wrong role goes to its own area. */
export default function RoleGate({ allow, children }: { allow: Role[]; children: ReactNode }) {
  const { token, role } = useSession();
  if (!token || !role) return <Redirect href="/login" />;
  if (!allow.includes(role)) return <Redirect href={homeFor(role)} />;
  return <>{children}</>;
}

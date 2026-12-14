import { Redirect } from "expo-router";
import { homeFor, useSession } from "@/lib/session";

/** Entry point: signed-out users see the welcome screen, everyone else lands in their role's area. */
export default function Index() {
  const { token, role } = useSession();
  if (!token || !role) return <Redirect href="/welcome" />;
  return <Redirect href={homeFor(role)} />;
}

import { Stack } from "expo-router/stack";
import RoleGate from "@/components/RoleGate";
import { LearnerProvider } from "@/lib/learner";
import { color } from "@/theme/tokens";

/** Learner area: everyone signed in can learn (contributors and admins too, like on the web). */
export default function LearnLayout() {
  return (
    <RoleGate allow={["learner", "contributor", "admin"]}>
      <LearnerProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper } }} />
      </LearnerProvider>
    </RoleGate>
  );
}

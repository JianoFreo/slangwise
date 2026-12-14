import { View } from "react-native";
import { router, usePathname } from "expo-router";
import { BookOpen, Database, LogOut, Shield } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { Button, Card, T } from "./ui";
import { color } from "@/theme/tokens";

/**
 * Account actions shared by every role: switch between the areas this role can open
 * (admins and contributors can also learn, like the web app) and log out.
 */
export default function AccountCard() {
  const { role, user, logout } = useSession();
  const path = usePathname();
  const areas = [
    { href: "/learn" as const, label: "Learner area", Icon: BookOpen, allowed: true },
    { href: "/contribute" as const, label: "Data Studio", Icon: Database, allowed: role === "contributor" || role === "admin" },
    { href: "/admin" as const, label: "Admin", Icon: Shield, allowed: role === "admin" },
  ].filter((a) => a.allowed && !path.startsWith(a.href));

  return (
    <Card style={{ gap: 12 }}>
      <View>
        <T weight="semibold">{user?.display_name ?? user?.username ?? "You"}</T>
        <T variant="small" style={{ textTransform: "capitalize" }}>{role ?? ""}{user?.email ? ` · ${user.email}` : ""}</T>
      </View>
      {areas.map(({ href, label, Icon }) => (
        <Button key={href} variant="secondary" icon={(p) => <Icon {...p} />} onPress={() => router.replace(href)}>{`Switch to ${label}`}</Button>
      ))}
      <Button variant="ghost" icon={(p) => <LogOut {...p} color={color.rose600} />} onPress={logout}>
        <T weight="semibold" tone={color.rose600}>Log out</T>
      </Button>
    </Card>
  );
}

import type { ComponentType } from "react";
import { Tabs } from "expo-router/js-tabs";
import type { LucideProps } from "lucide-react-native";
import { color, font } from "@/theme/tokens";

/** One bottom-tab destination. `name` is the route file inside the role's (tabs) folder. */
export interface NavItem { name: string; label: string; icon: ComponentType<LucideProps> }

/**
 * Role shell, the mobile version of frontend/src/components/RoleShell.tsx: the web sidebar / mobile tab bar
 * becomes a native bottom tab bar. Each role passes its own NAV, exactly like the web shells do.
 */
export default function RoleShell({ nav }: { nav: NavItem[] }) {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.brand700,
        tabBarInactiveTintColor: color.stone500,
        tabBarLabelStyle: { fontFamily: font.sansMedium, fontSize: 11 },
        tabBarStyle: { backgroundColor: color.white, borderTopColor: color.stone200 },
        sceneStyle: { backgroundColor: color.paper },
      }}
    >
      {nav.map(({ name, label, icon: Icon }) => (
        <Tabs.Screen key={name} name={name} options={{ title: label, tabBarIcon: ({ color: c, size }) => <Icon color={c} size={size - 2} /> }} />
      ))}
    </Tabs>
  );
}

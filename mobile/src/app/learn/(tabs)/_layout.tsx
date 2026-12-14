import { Tabs } from "expo-router/js-tabs";
import { BookOpen, Home, MessagesSquare, SlidersHorizontal, UserRound } from "lucide-react-native";
import { tabIcon, tabScreenOptions } from "@/components/tabOptions";

export default function LearnerTabs() {
  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: tabIcon(Home) }} />
      <Tabs.Screen name="courses" options={{ title: "Courses", tabBarIcon: tabIcon(BookOpen) }} />
      <Tabs.Screen name="studio" options={{ title: "Studio", tabBarIcon: tabIcon(SlidersHorizontal) }} />
      <Tabs.Screen name="chat" options={{ title: "Chat", tabBarIcon: tabIcon(MessagesSquare) }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: tabIcon(UserRound) }} />
    </Tabs>
  );
}

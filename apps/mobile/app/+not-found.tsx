import { router } from "expo-router";
import { View } from "react-native";
import { Empty } from "@/components/ui";
import { colors } from "@/constants/theme";

export default function NotFound() {
  return (
    <View style={{ flex: 1, justifyContent: "center", backgroundColor: colors.cream }}>
      <Empty
        icon="compass-outline"
        title="Page not found"
        action="Go home"
        onAction={() => router.replace("/")}
      />
    </View>
  );
}

import { type AnnouncementCategory, ANNOUNCEMENT_CATEGORIES, labelFor } from "@tricult/shared";
import { useState } from "react";
import { View } from "react-native";
import { AnnouncementCard } from "@/components/cards";
import { Screen } from "@/components/Screen";
import { ChipRow, Empty } from "@/components/ui";
import { space } from "@/constants/theme";
import { useBundle } from "@/hooks/useContent";

export default function Announcements() {
  const { announcements } = useBundle();
  const [category, setCategory] = useState<AnnouncementCategory | null>(null);
  const used = ANNOUNCEMENT_CATEGORIES.filter((c) => announcements.some((a) => a.category === c));
  // The server already orders urgent and pinned items first.
  const results = announcements.filter((a) => !category || a.category === category);
  return (
    <Screen>
      {used.length > 1 && (
        <View style={{ marginHorizontal: -space.lg }}>
          <ChipRow
            label="Category"
            value={category}
            onChange={setCategory}
            options={used.map((c) => ({ value: c, label: labelFor(c) }))}
          />
        </View>
      )}
      {results.map((a) => (
        <AnnouncementCard key={a.id} announcement={a} />
      ))}
      {!results.length && <Empty icon="megaphone-outline" title="No announcements yet" />}
    </Screen>
  );
}

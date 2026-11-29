import { matchesQuery } from "@tricult/shared";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { Panel } from "@/components/detail";
import { Screen } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Empty, Icon, SearchField } from "@/components/ui";
import { colors, space, TOUCH } from "@/constants/theme";
import { useBundle } from "@/hooks/useContent";

export default function Faqs() {
  const { faqs } = useBundle();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const results = faqs.filter((f) => matchesQuery(query, [f.question, f.answer, f.category]));
  return (
    <Screen>
      <SearchField value={query} onChange={setQuery} placeholder="Search questions" />
      {results.map((faq) => {
        const expanded = open === faq.id;
        return (
          <Panel key={faq.id}>
            <Pressable
              onPress={() => setOpen(expanded ? null : faq.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: space.md,
                minHeight: TOUCH,
              }}
            >
              <View style={{ flex: 1 }}>
                <Txt variant="item">{faq.question}</Txt>
              </View>
              <Icon
                name={expanded ? "chevron-up" : "chevron-down"}
                size={20}
                color={colors.purple}
              />
            </Pressable>
            {expanded && <Txt>{faq.answer}</Txt>}
          </Panel>
        );
      })}
      {!results.length && (
        <Empty icon="help-circle-outline" title={faqs.length ? "No matches" : "No questions yet"} />
      )}
    </Screen>
  );
}

import { Stack, useLocalSearchParams } from "expo-router";
import { Gone, Panel } from "@/components/detail";
import { Screen } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Button, openLink, Sample } from "@/components/ui";
import { useBundle } from "@/hooks/useContent";

export default function Information() {
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const { infoPages, event } = useBundle();
  const pages = infoPages.filter((p) => p.kind === kind);
  if (!pages.length) return <Gone />;
  return (
    <Screen>
      <Stack.Screen options={{ title: pages[0]!.title }} />
      {kind === "VENUE" && (event.venueName || event.venueAddress) && (
        <Panel>
          {event.venueName && <Txt variant="item">{event.venueName}</Txt>}
          {event.venueAddress && <Txt>{event.venueAddress}</Txt>}
        </Panel>
      )}
      {pages.map((page) => (
        <Panel key={page.id}>
          <Txt variant="heading">{page.title}</Txt>
          <Sample show={page.isDemo} />
          <Txt>{page.body}</Txt>
          {page.phone && (
            <Button
              icon="call"
              title={`Call ${page.phone}`}
              onPress={() => openLink(`tel:${page.phone!.replace(/\s/g, "")}`)}
            />
          )}
          {page.email && (
            <Button
              tone="secondary"
              icon="mail"
              title={page.email}
              onPress={() => openLink(`mailto:${page.email}`)}
            />
          )}
          {page.url && (
            <Button
              tone="secondary"
              icon="open-outline"
              title="Open link"
              onPress={() => openLink(page.url!)}
            />
          )}
        </Panel>
      ))}
    </Screen>
  );
}

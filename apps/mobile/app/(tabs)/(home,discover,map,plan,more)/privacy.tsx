/**
 * What this build does with information, readable inside the app as both stores expect. Keep it
 * in step with the behaviour of the code and with the published privacy policy.
 */
import { MAP_RELEASED } from "@tricult/shared";
import { Panel } from "@/components/detail";
import { Screen } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Button, openLink, Section } from "@/components/ui";
import { useBundle } from "@/hooks/useContent";
import { DEMO } from "@/services/demo";

const SENT = [
  [
    "Usage counts, only if you switch them on",
    "Which pages are opened, what is saved and what is searched for, without your name, an account or a device identifier. Numbers and email addresses are removed from search text. You can switch this off in Settings at any time.",
  ],
  [
    "Feedback, only if you send it",
    "The message and rating you write. No name is attached, so do not include personal details.",
  ],
  [
    "Connections",
    "Downloading event information contacts the organiser's server, which receives your network address as any website does.",
  ],
] as const;

const KEPT = [
  [
    "On your phone",
    "Saved items, settings, reminders and a copy of the event information. Removing the app deletes them.",
  ],
  [
    "Notifications",
    "Reminders are scheduled on your phone and need your permission. No push messages are sent.",
  ],
] as const;

const NOT_COLLECTED = `No account, name, contacts, photos, payments or advertising identifier. No tracking across apps${
  MAP_RELEASED ? "." : ", and your location is not used."
}`;

function Items({ items }: { items: ReadonlyArray<readonly [string, string]> }) {
  return items.map(([title, body]) => (
    <Panel key={title}>
      <Txt variant="item">{title}</Txt>
      <Txt>{body}</Txt>
    </Panel>
  ));
}

export default function Privacy() {
  const { event } = useBundle();
  return (
    <Screen>
      {DEMO ? (
        <Panel>
          <Txt variant="item">This is a test build</Txt>
          <Txt>
            It contains fixed demonstration content and sends nothing: no usage counts, no feedback
            and no downloads of event information.
          </Txt>
        </Panel>
      ) : (
        <Section title="What is sent">
          <Items items={SENT} />
        </Section>
      )}
      <Section title="What stays with you">
        <Items items={KEPT} />
      </Section>
      <Section title="What is not collected">
        <Panel>
          <Txt>{NOT_COLLECTED}</Txt>
        </Panel>
      </Section>
      {event.privacyPolicyUrl && (
        <Button
          icon="document-text-outline"
          title="Full privacy policy"
          onPress={() => openLink(event.privacyPolicyUrl!)}
        />
      )}
      {event.supportEmail && (
        <Button
          tone="secondary"
          icon="mail-outline"
          title="Contact about privacy"
          onPress={() => openLink(`mailto:${event.supportEmail}`)}
        />
      )}
    </Screen>
  );
}

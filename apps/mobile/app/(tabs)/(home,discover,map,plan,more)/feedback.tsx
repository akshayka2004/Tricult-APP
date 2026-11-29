import { Redirect } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { feedbackSchema } from "@tricult/shared";
import { useState } from "react";
import { TextInput, View } from "react-native";
import { Screen } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Button, Chip, Empty } from "@/components/ui";
import { colors, fonts, radius, space } from "@/constants/theme";
import { post } from "@/services/api";
import { DEMO } from "@/services/demo";

export default function FeedbackRoute() {
  // The test build has nowhere to send feedback to.
  return DEMO ? <Redirect href="/" /> : <Feedback />;
}

function Feedback() {
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState<number | undefined>();
  const [problem, setProblem] = useState<string | null>(null);
  const send = useMutation({
    mutationFn: (body: unknown) => post("/v1/feedback", body),
    networkMode: "always",
  });

  const submit = () => {
    const parsed = feedbackSchema.safeParse({ message, rating });
    if (!parsed.success) {
      setProblem(parsed.error.issues[0]!.message);
      return;
    }
    setProblem(null);
    send.mutate(parsed.data);
  };

  if (send.isSuccess) {
    return (
      <Screen>
        <Empty
          icon="checkmark-circle-outline"
          title="Thank you"
          message="Your feedback reached the organisers."
          action="Write another"
          onAction={() => {
            setMessage("");
            setRating(undefined);
            send.reset();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Txt variant="item">How is it going? (optional)</Txt>
      <View style={{ flexDirection: "row", gap: space.sm, flexWrap: "wrap" }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Chip
            key={n}
            label={`${n} of 5`}
            selected={rating === n}
            onPress={() => setRating(rating === n ? undefined : n)}
          />
        ))}
      </View>
      <Txt variant="item">Your message</Txt>
      <TextInput
        value={message}
        onChangeText={setMessage}
        multiline
        maxLength={1500}
        accessibilityLabel="Your message"
        placeholder="What worked, what did not?"
        placeholderTextColor={colors.muted}
        style={{
          minHeight: 140,
          textAlignVertical: "top",
          borderWidth: 2,
          borderColor: colors.ink,
          borderRadius: radius.md,
          backgroundColor: colors.paper,
          padding: space.md,
          fontFamily: fonts.body,
          fontSize: 16,
          color: colors.ink,
        }}
      />
      <Txt variant="small" color={colors.muted}>
        Sent without your name. Do not include personal details.
      </Txt>
      {(problem || send.isError) && (
        <Txt color={colors.danger} accessibilityRole="alert">
          {problem ?? `${send.error?.message} Your message is still here.`}
        </Txt>
      )}
      <Button title="Send feedback" icon="send" busy={send.isPending} onPress={submit} />
    </Screen>
  );
}

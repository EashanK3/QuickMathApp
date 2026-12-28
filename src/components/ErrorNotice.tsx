import React from "react";
import { Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import { AppError } from "../errors";
import { canReport, reportProblem } from "../support";
import { T } from "../theme";

interface Props {
  error: AppError | null;
  style?: ViewStyle;
  align?: "left" | "center";
}

// Shows an error the way its kind calls for: user-fixable errors plainly in
// red, app problems in a "not your fault" card. Both get a report link.
export default function ErrorNotice({ error, style, align = "left" }: Props) {
  if (!error) return null;
  const textAlign = align;
  const report = canReport && (
    <Pressable onPress={() => reportProblem(error)} hitSlop={8}>
      <Text style={[s.report, { textAlign }]}>Report this problem</Text>
    </Pressable>
  );

  if (error.kind === "user") {
    return (
      <View style={[s.wrap, style]}>
        <Text style={[s.userText, { textAlign }]}>{error.message}</Text>
        {report}
      </View>
    );
  }

  return (
    <View style={[s.wrap, s.appCard, style]}>
      <Text style={[s.appTitle, { textAlign }]}>Not your fault</Text>
      <Text style={[s.appText, { textAlign }]}>{error.message}</Text>
      {report}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginTop: 12 },
  userText: { color: T.red, fontSize: 13, lineHeight: 19 },
  appCard: {
    backgroundColor: T.surface,
    borderColor: T.border,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  appTitle: { color: T.gold, fontSize: 13, fontWeight: "600", marginBottom: 4 },
  appText: { color: T.textDim, fontSize: 13, lineHeight: 19 },
  report: { color: T.accent, fontSize: 12, marginTop: 8 },
});

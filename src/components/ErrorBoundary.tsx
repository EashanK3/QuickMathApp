import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { APP_FAULT_MESSAGE, AppError } from "../errors";
import { canReport, reportProblem } from "../support";
import { T } from "../theme";

interface State {
  error: AppError | null;
}

// Catches a crash anywhere on screen and shows a "not your fault" page with
// Try again and Report, instead of a blank or frozen app.
export default class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(e: unknown): State {
    const detail = e instanceof Error ? `${e.name}: ${e.message}\n${e.stack ?? ""}`.slice(0, 1500) : String(e);
    return { error: { kind: "app", message: APP_FAULT_MESSAGE, where: "App crash", detail } };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <View style={s.root}>
        <Text style={s.title}>QuickMath hit a bug</Text>
        <Text style={s.body}>{error.message}</Text>
        <Text style={s.body}>Your progress is saved.</Text>
        <Pressable style={s.primaryBtn} onPress={() => this.setState({ error: null })}>
          <Text style={s.primaryBtnText}>Try again</Text>
        </Pressable>
        {canReport && (
          <Pressable style={{ marginTop: 16 }} onPress={() => reportProblem(error)}>
            <Text style={s.report}>Report this problem</Text>
          </Pressable>
        )}
      </View>
    );
  }
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: T.bg, alignItems: "center", justifyContent: "center", padding: 24 },
  title: { color: T.text, fontSize: 22, fontWeight: "600", marginBottom: 10 },
  body: { color: T.textDim, fontSize: 14, lineHeight: 20, textAlign: "center", marginBottom: 6, maxWidth: 340 },
  primaryBtn: { backgroundColor: T.accent, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 32, marginTop: 18 },
  primaryBtnText: { color: T.bg, fontWeight: "600", fontSize: 15 },
  report: { color: T.accent, fontSize: 14 },
});

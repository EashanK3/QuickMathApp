import Constants from "expo-constants";
import { Linking, Platform } from "react-native";
import { AppError } from "./errors";

// Where "Report this problem" sends reports. While this is empty, the report
// button is hidden.
export const SUPPORT_EMAIL = "eashankumar2016@gmail.com";

export const canReport = SUPPORT_EMAIL.trim() !== "";

// Opens the player's email app with the problem filled in; they choose
// whether to send it. Contains no account details or passwords.
export async function reportProblem(error: AppError): Promise<void> {
  if (!canReport) return;
  const version = Constants.expoConfig?.version ?? "unknown";
  const subject = `QuickMath problem report: ${error.where}`;
  const body = [
    "What were you doing when this happened? (optional)",
    "",
    "",
    "---- Details for the QuickMath team ----",
    `Where: ${error.where}`,
    `Type: ${error.kind === "app" ? "app problem" : "user-fixable problem"}`,
    `Shown to player: ${error.message}`,
    `Technical: ${error.detail || "none"}`,
    `App version: ${version}`,
    `Platform: ${Platform.OS} ${String(Platform.Version ?? "")}`.trim(),
    `Time: ${new Date().toISOString()}`,
  ].join("\n");
  const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  try {
    await Linking.openURL(url);
  } catch {
    // no email app available; nothing else we can do from here
  }
}

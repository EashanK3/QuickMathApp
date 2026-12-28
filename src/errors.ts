import { Platform } from "react-native";

// Every error a player can see is one of two kinds:
//  - "user": something the player can fix (wrong password, no internet, a
//    typo in a room code). Shown plainly.
//  - "app":  a problem on QuickMath's side (server down, a bug). Shown with a
//    "not your fault" message.
// Both kinds offer "Report this problem" (see components/ErrorNotice.tsx).
export type ErrorKind = "user" | "app";

export interface AppError {
  kind: ErrorKind;
  message: string; // shown to the player
  where: string; // which feature, e.g. "Sign in" — included in reports
  detail: string; // technical details — included in reports, never shown
}

export function isAppError(e: unknown): e is AppError {
  return !!e && typeof e === "object" && "kind" in e && "message" in e && "where" in e && "detail" in e;
}

export function userError(message: string, where: string): AppError {
  return { kind: "user", message, where, detail: "" };
}

export const APP_FAULT_MESSAGE = "Something went wrong in QuickMath. It's not your fault, and we'll fix it in an update.";

function technicalDetail(e: unknown): string {
  if (e instanceof Error) {
    const extra = e as Error & { status?: number; code?: string };
    const parts = [`${e.name}: ${e.message}`];
    if (extra.status) parts.push(`status ${extra.status}`);
    if (extra.code) parts.push(`code ${extra.code}`);
    return parts.join(" | ");
  }
  if (e && typeof e === "object") {
    try {
      return JSON.stringify(e);
    } catch {
      // fall through
    }
  }
  return String(e);
}

function messageOf(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return String(e ?? "");
}

// Account problems the player can fix, as Supabase words them.
const USER_FIXABLE: { pattern: RegExp; message: string }[] = [
  { pattern: /invalid login credentials/i, message: "Wrong email or password." },
  { pattern: /email not confirmed/i, message: "Confirm your email first. Check your inbox for the link." },
  { pattern: /already (registered|been registered|exists)/i, message: "That email already has an account. Sign in instead." },
  { pattern: /password should be|password is too weak|weak password/i, message: "Choose a stronger password (at least 6 characters)." },
  { pattern: /invalid email|unable to validate email|email address .* is invalid/i, message: "That email address doesn't look right." },
];

const NETWORK_FAILURE = /failed to fetch|network request failed|load failed|networkerror|network error|fetch failed|aborted|timed out|timeout/i;

// True if the device can reach the internet at all. Used to tell "you're
// offline" (the player can fix it) from "our server is down" (our fault).
export async function hasInternet(): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    await fetch("https://www.google.com/generate_204", {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
      // On web a cross-site request is only allowed as an opaque one.
      ...(Platform.OS === "web" ? { mode: "no-cors" as RequestMode } : {}),
    });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// Turns anything thrown into an AppError. `service` names what couldn't be
// reached, for the "not responding" message.
export async function describeError(
  e: unknown,
  where: string,
  service: string = "QuickMath's server"
): Promise<AppError> {
  if (isAppError(e)) return e;
  const text = messageOf(e);
  const detail = technicalDetail(e);

  for (const { pattern, message } of USER_FIXABLE) {
    if (pattern.test(text)) return { kind: "user", message, where, detail };
  }

  if (e instanceof TypeError || NETWORK_FAILURE.test(text)) {
    if (!(await hasInternet())) {
      return {
        kind: "user",
        message: "You seem to be offline. Check your internet connection and try again.",
        where,
        detail,
      };
    }
    return {
      kind: "app",
      message: `${service} isn't responding right now. It's not your fault, and we're working on a fix.`,
      where,
      detail,
    };
  }

  return { kind: "app", message: APP_FAULT_MESSAGE, where, detail };
}

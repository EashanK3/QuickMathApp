import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { isOllamaReachable } from "../ai/ollamaClient";

// App Store and Play Store builds never show the coach: it needs an Ollama
// server on the player's own network, which store reviewers and almost all
// players don't have. Web and development builds keep it.
const COACH_ALLOWED = Platform.OS === "web" || __DEV__;

// True once the Ollama server at `host` has answered. Stays false while
// checking and when it can't be reached, so the AI coach stays hidden for
// players on other networks. Rechecks whenever the host changes.
export function useOllamaReachable(host: string): boolean {
  const [reachable, setReachable] = useState(false);
  useEffect(() => {
    if (!COACH_ALLOWED) return;
    let cancelled = false;
    setReachable(false);
    isOllamaReachable(host).then((ok) => {
      if (!cancelled) setReachable(ok);
    });
    return () => {
      cancelled = true;
    };
  }, [host]);
  return reachable;
}

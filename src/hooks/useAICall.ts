import { useCallback, useRef, useState } from "react";
import { AppError, describeError } from "../errors";

// Generic "call an async AI function, track loading/result/error" hook.
// Guards against a stale response landing after a newer call started (e.g.
// user taps the button twice) by tagging each call with an id.
export function useAICall(fn: () => Promise<string>, where: string = "AI coach") {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<AppError | null>(null);
  const callId = useRef(0);

  const run = useCallback(async () => {
    const id = ++callId.current;
    setLoading(true);
    setError(null);
    try {
      const text = await fn();
      if (id === callId.current) setResult(text);
    } catch (e) {
      const described = await describeError(e, where, "The AI coach");
      if (id === callId.current) setError(described);
    } finally {
      if (id === callId.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fn, where]);

  const reset = useCallback(() => {
    callId.current++;
    setResult(null);
    setError(null);
    setLoading(false);
  }, []);

  return { loading, result, error, run, reset };
}

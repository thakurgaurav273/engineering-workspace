"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Speech to text with the browser's own engine (Web Speech API): Chrome and Edge on desktop and
 * Android, Safari on iPhone and Mac. Our servers never receive audio. Where it isn't available
 * (Firefox, some in-app browsers) `supported` is false and the caller falls back to typing,
 * which still works with the phone keyboard's own dictation.
 *
 * One utterance per start(): the engine stops after a pause, which suits "say the issue in a
 * sentence". Results arrive as `interim` while speaking and `final` when done.
 */

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult:
    | ((e: {
        resultIndex: number;
        results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
      }) => void)
    | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

const ctor = (): (new () => Recognition) | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

const ERRORS: Record<string, string> = {
  "not-allowed":
    "Microphone access is blocked. Allow it in your browser's site settings, or type instead.",
  "service-not-allowed": "Speech input isn't available in this browser. Type instead.",
  "audio-capture": "No microphone was found.",
  network: "Speech recognition needs an internet connection.",
  "no-speech": "Didn't catch that. Tap the mic and try again.",
  "language-not-supported": "Speech input doesn't support your language setting. Type instead.",
};

export function useSpeechRecognition({ onFinal }: { onFinal: (text: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const finalText = useRef("");
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;

  useEffect(() => setSupported(!!ctor()), []);
  useEffect(() => () => rec.current?.abort(), []);

  const start = useCallback(() => {
    const Ctor = ctor();
    if (!Ctor || rec.current) return;
    const r = new Ctor();
    // The device's language (en-IN, en-US, hi-IN…) recognises local names and accents best.
    r.lang = navigator.language || "en-IN";
    r.continuous = false;
    r.interimResults = true;
    r.maxAlternatives = 1;
    finalText.current = "";
    setInterim("");
    setError(null);

    r.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText.current += res[0].transcript;
        else live += res[0].transcript;
      }
      setInterim((finalText.current + live).trim());
    };
    r.onerror = (e) => {
      if (e.error !== "aborted")
        setError(ERRORS[e.error] ?? "Speech input stopped. Try again or type instead.");
    };
    r.onend = () => {
      rec.current = null;
      setListening(false);
      const text = finalText.current.trim();
      setInterim("");
      if (text) onFinalRef.current(text);
    };

    try {
      r.start();
      rec.current = r;
      setListening(true);
    } catch {
      setError("Couldn't start the microphone. Type instead.");
    }
  }, []);

  /** Stops listening; whatever was heard so far is delivered through onFinal. */
  const stop = useCallback(() => rec.current?.stop(), []);
  /** Stops and discards what was heard. */
  const cancel = useCallback(() => {
    finalText.current = "";
    rec.current?.abort();
  }, []);

  return {
    supported,
    listening,
    interim,
    error,
    start,
    stop,
    cancel,
    clearError: () => setError(null),
  };
}

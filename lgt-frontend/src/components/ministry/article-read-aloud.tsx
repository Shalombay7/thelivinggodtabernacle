"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type PlaybackState = "idle" | "playing" | "paused" | "unavailable";

function getReadableText(html: string) {
  const document = new DOMParser().parseFromString(html, "text/html");
  document.querySelectorAll("script, style, noscript").forEach((element) => element.remove());
  return (document.body.textContent ?? "").replace(/\s+/g, " ").trim();
}

function splitForSpeech(text: string, maxCharacters = 1100) {
  const sentences = text.match(/[^.!?]+(?:[.!?]+[”’\"]*|$)/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    const next = `${current} ${sentence}`.trim();
    if (next.length > maxCharacters && current) {
      chunks.push(current);
      current = sentence.trim();
    } else {
      current = next;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export function ArticleReadAloud({ html }: { html: string }) {
  const [state, setState] = useState<PlaybackState>("idle");
  const [rate, setRate] = useState(1);
  const chunksRef = useRef<string[]>([]);
  const indexRef = useRef(0);
  const rateRef = useRef(rate);
  rateRef.current = rate;

  const speakNext = useCallback(() => {
    const chunk = chunksRef.current[indexRef.current];
    if (!chunk) {
      setState("idle");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(chunk);
    utterance.lang = "en-US";
    utterance.rate = rateRef.current;
    utterance.onend = () => {
      indexRef.current += 1;
      speakNext();
    };
    utterance.onerror = () => setState("idle");
    window.speechSynthesis.speak(utterance);
  }, []);

  useEffect(() => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setState("unavailable");
    }
    return () => window.speechSynthesis?.cancel();
  }, []);

  function play() {
    const text = getReadableText(html);
    if (!text || !("speechSynthesis" in window)) {
      setState("unavailable");
      return;
    }
    window.speechSynthesis.cancel();
    chunksRef.current = splitForSpeech(text);
    indexRef.current = 0;
    setState("playing");
    speakNext();
  }

  function pauseOrResume() {
    if (state === "playing") {
      window.speechSynthesis.pause();
      setState("paused");
    } else if (state === "paused") {
      window.speechSynthesis.resume();
      setState("playing");
    }
  }

  function stop() {
    window.speechSynthesis.cancel();
    chunksRef.current = [];
    indexRef.current = 0;
    setState("idle");
  }

  return (
    <section aria-labelledby="article-audio-title" className="professional-panel mb-6 p-5 sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="eyebrow">Listen instead of read</p>
          <h2 id="article-audio-title" className="mt-1 font-[family-name:var(--font-heading)] text-2xl text-[var(--color-primary)]">Audio version of this teaching</h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">Uses the voice available on your device. Playback starts when you press play.</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
          <span>Speed</span>
          <select value={rate} onChange={(event) => setRate(Number(event.target.value))} className="rounded-lg border border-[rgba(54,85,143,0.2)] bg-[var(--color-surface-strong)] px-3 py-2 text-[var(--color-ink)]">
            <option value={0.85}>0.85×</option>
            <option value={1}>1×</option>
            <option value={1.15}>1.15×</option>
          </select>
        </label>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        {state === "playing" || state === "paused" ? <>
          <button type="button" onClick={pauseOrResume} className="button-primary px-5 py-3">{state === "paused" ? "Resume listening" : "Pause"}</button>
          <button type="button" onClick={stop} className="button-secondary px-5 py-3">Stop</button>
        </> : <button type="button" onClick={play} disabled={state === "unavailable"} className="button-primary px-5 py-3 disabled:cursor-not-allowed disabled:opacity-60">▶ Play the teaching</button>}
      </div>
      <p aria-live="polite" className="mt-3 text-xs text-[var(--color-muted-soft)]">
        {state === "playing" ? "Reading the Malachi 4:5–6 teaching aloud…" : state === "paused" ? "Playback paused." : state === "unavailable" ? "Audio playback is not supported by this browser." : "Listen to the complete article, including its Bible references."}
      </p>
    </section>
  );
}

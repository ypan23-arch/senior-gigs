"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Job, UserWorkPreferences } from "../domain/types";
import { useI18n } from "./I18n";
import { jobNarration } from "./jobNarration";
import { S833Icon } from "./S833Icon";
import {
  claimSpeech,
  ownsSpeech,
  releaseSpeech,
} from "../services/speechPlayback";

type Playback = "idle" | "loading" | "playing" | "paused" | "done" | "error";
const supported = () =>
  typeof window !== "undefined" &&
  "speechSynthesis" in window &&
  "SpeechSynthesisUtterance" in window;

export function JobSpeech({
  job,
  preferences,
  compact = false,
  iconOnly = false,
}: {
  job: Job;
  preferences: UserWorkPreferences;
  compact?: boolean;
  iconOnly?: boolean;
}) {
  const { language, t } = useI18n();
  const [status, setStatus] = useState<Playback>("idle");
  const [available, setAvailable] = useState(true);
  const cursor = useRef(0);
  const owner = useRef(Symbol("job-speech"));
  const generation = useRef(0);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancel = useCallback((release = true) => {
    generation.current += 1;
    clearTimeout(timer.current);
    utterance.current = null;
    const hasQueue = release
      ? releaseSpeech(owner.current)
      : ownsSpeech(owner.current);
    if (hasQueue && supported()) window.speechSynthesis.cancel();
  }, []);
  const stop = useCallback(() => {
    cancel();
    cursor.current = 0;
    setStatus("idle");
  }, [cancel]);

  useEffect(() => {
    setAvailable(supported());
    const hide = () => {
      if (document.hidden) stop();
    };
    window.addEventListener("pagehide", stop);
    window.addEventListener("hashchange", stop);
    document.addEventListener("visibilitychange", hide);
    return () => {
      cancel();
      window.removeEventListener("pagehide", stop);
      window.removeEventListener("hashchange", stop);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [cancel, stop]);

  const play = () => {
    if (!supported()) {
      setAvailable(false);
      return;
    }
    const resumeAt = status === "paused" ? cursor.current : 0;
    cancel();
    claimSpeech(owner.current, stop);
    const token = generation.current;
    const synth = window.speechSynthesis;
    const chunks = jobNarration(job, preferences, language);
    setStatus("loading");
    const fail = () => {
      if (token !== generation.current) return;
      cancel();
      setStatus("error");
    };
    const speak = (index: number) => {
      if (token !== generation.current) return;
      cursor.current = index;
      if (index >= chunks.length) {
        releaseSpeech(owner.current);
        setStatus("done");
        return;
      }
      const next = new SpeechSynthesisUtterance(chunks[index]);
      utterance.current = next; // Keep a reference until the engine finishes.
      next.lang = language === "zh" ? "zh-CN" : "en-US";
      next.rate = 0.9;
      const voices = synth.getVoices(); // Refresh on every chunk: voices may load asynchronously.
      const candidates = voices.filter(
        (voice) =>
          voice.lang.replace("_", "-").toLowerCase() ===
          next.lang.toLowerCase(),
      );
      const voice =
        candidates.find((item) => item.localService) ?? candidates[0];
      if (voice) next.voice = voice;
      next.onstart = () => {
        if (token !== generation.current || utterance.current !== next) return;
        clearTimeout(timer.current);
        setStatus("playing");
      };
      next.onend = () => {
        if (token !== generation.current || utterance.current !== next) return;
        clearTimeout(timer.current);
        utterance.current = null;
        speak(index + 1);
      };
      next.onerror = () => {
        if (utterance.current === next) fail();
      };
      timer.current = setTimeout(fail, 10000);
      try {
        synth.resume();
        synth.speak(next);
      } catch {
        fail();
      }
    };
    speak(resumeAt);
  };

  const pause = () => {
    // Restart the current short sentence on resume, avoiding dropped text on mobile engines.
    cancel(false);
    setStatus("paused");
  };
  const active =
    status === "playing" || status === "loading" || status === "paused";
  const label =
    status === "playing"
      ? "暂停播报"
      : status === "paused"
        ? "继续播报"
        : status === "loading"
          ? "正在准备"
          : status === "done"
            ? "再听一遍"
            : "听工作";
  return (
    <div
      className={`jobSpeech${compact ? " compactSpeech" : ""}${iconOnly ? " iconOnlySpeech" : ""}`}
      aria-label={t("工作语音播报")}
    >
      <div className="speechControls">
        <button
          className="secondary speechToggle"
          type="button"
          disabled={!available || status === "loading"}
          aria-label={compact ? `${t(label)}：${t(job.title)}` : undefined}
          onClick={status === "playing" ? pause : play}
        >
          {status !== "playing" ? (
            <S833Icon name="speaker" size={iconOnly ? 27 : 22} />
          ) : (
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {status === "playing" ? (
                <path d="M8 5v14M16 5v14" strokeWidth="3" />
              ) : (
                <path d="M11 4 6 8H3v8h3l5 4V4ZM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" />
              )}
            </svg>
          )}
          <span className={iconOnly ? "srOnly" : undefined}>{t(label)}</span>
        </button>
        {active && !iconOnly && (
          <button
            className="secondary"
            type="button"
            onClick={stop}
            aria-label={
              compact ? `${t("停止播报")}：${t(job.title)}` : undefined
            }
          >
            {t("停止播报")}
          </button>
        )}
      </div>
      <p
        className={available && status !== "error" ? "srOnly" : "speechError"}
        role="status"
        aria-live="polite"
      >
        {t(
          !available
            ? "当前浏览器不支持语音播报，请使用系统朗读功能。"
            : status === "error"
              ? "暂时无法播报，请重试或检查设备语音设置。"
              : status === "paused"
                ? "已暂停"
                : status === "playing"
                  ? "正在播报工作"
                  : status === "done"
                    ? "播报结束"
                    : "",
        )}
      </p>
    </div>
  );
}

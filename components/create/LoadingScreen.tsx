"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { KeyRound, Loader2 } from "lucide-react";
import {
  LOADING_STATUS_MESSAGES,
  LOADING_WITTY_MESSAGES,
} from "@/lib/create-options";
import {
  buildGenerateStoryRequest,
  createFallbackEscapeRoom,
  normalizeGeneratedRoom,
  readCreateFormFromStorage,
  storeGeneratedRoom,
} from "@/lib/generated-story";
import type { GeneratedEscapeRoom } from "@/types/generated-story";

function getCompletionMessage(): string {
  return (
    LOADING_STATUS_MESSAGES.find((m) => m.minProgress === 100)?.message ??
    "방탈출 준비 완료! 에디터로 이동합니다."
  );
}

export function LoadingScreen() {
  const router = useRouter();
  const [progress, setProgress] = useState(0);
  const [wittyIndex, setWittyIndex] = useState(0);
  const [apiDone, setApiDone] = useState(false);
  const apiDoneRef = useRef(false);

  const statusMessage =
    progress >= 100 ? getCompletionMessage() : LOADING_WITTY_MESSAGES[wittyIndex];

  useEffect(() => {
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        const cap = apiDoneRef.current ? 100 : 92;
        if (prev >= cap) {
          if (cap === 100) clearInterval(progressInterval);
          return cap;
        }
        const increment = prev < 30 ? 2.4 : prev < 70 ? 1.8 : prev < 90 ? 1.1 : 0.7;
        return Math.min(cap, prev + increment);
      });
    }, 120);

    return () => clearInterval(progressInterval);
  }, []);

  useEffect(() => {
    const messageInterval = setInterval(() => {
      setWittyIndex((prev) => (prev + 1) % LOADING_WITTY_MESSAGES.length);
    }, 2000);

    return () => clearInterval(messageInterval);
  }, []);

  useEffect(() => {
    const abort = new AbortController();

    async function generateStory() {
      const payload = buildGenerateStoryRequest(readCreateFormFromStorage());

      try {
        const response = await fetch("/api/generate-story", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: abort.signal,
        });
        const json: unknown = await response.json();
        const room =
          normalizeGeneratedRoom(json) ?? createFallbackEscapeRoom(payload);
        persistRoom(room);
      } catch {
        if (abort.signal.aborted) return;
        persistRoom(createFallbackEscapeRoom(payload));
      } finally {
        if (!abort.signal.aborted) {
          apiDoneRef.current = true;
          setApiDone(true);
        }
      }
    }

    void generateStory();
    return () => abort.abort();
  }, []);

  useEffect(() => {
    if (progress < 100 || !apiDone) return;

    const redirectTimer = setTimeout(() => {
      router.push("/editor");
    }, 700);

    return () => clearTimeout(redirectTimer);
  }, [progress, apiDone, router]);

  function persistRoom(room: GeneratedEscapeRoom) {
    storeGeneratedRoom(room);
  }

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md space-y-8 text-center"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-xl shadow-violet-500/30">
          {progress < 100 ? (
            <Loader2 className="h-8 w-8 animate-spin text-white" />
          ) : (
            <KeyRound className="h-8 w-8 text-white" />
          )}
        </div>

        <div>
          <h1 className="text-xl font-bold text-white sm:text-2xl">
            AI가 방탈출을 생성하는 중
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            잠시만 기다려 주세요. 마법 같은 일이 벌어지고 있습니다.
          </p>
        </div>

        <div className="space-y-3">
          <div className="relative h-3 overflow-hidden rounded-full bg-slate-800">
            <motion.div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-400"
              initial={{ width: "0%" }}
              animate={{ width: `${progress}%` }}
              transition={{ ease: "easeOut", duration: 0.3 }}
            />
            <motion.div
              className="absolute inset-y-0 left-0 rounded-full bg-white/20"
              animate={{ width: `${progress}%` }}
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)",
              }}
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-400">진행률</span>
            <motion.span
              key={Math.floor(progress)}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-bold tabular-nums text-violet-300"
            >
              {Math.round(progress)}%
            </motion.span>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.p
            key={statusMessage}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="min-h-[3rem] text-sm leading-relaxed text-slate-300"
          >
            {statusMessage}
          </motion.p>
        </AnimatePresence>

        {progress >= 100 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300"
          >
            생성 완료! 곧 에디터로 이동합니다...
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

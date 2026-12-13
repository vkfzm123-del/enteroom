"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Sparkles, Wand2 } from "lucide-react";
import Link from "next/link";
import { DEFAULT_FORM_STATE } from "@/lib/create-options";
import type { CreateFormState } from "@/types/create-form";
import { DetailOptions } from "./DetailOptions";
import { ModeSelection } from "./ModeSelection";
import { StoryInput } from "./StoryInput";

export function CreateForm() {
  const router = useRouter();
  const [form, setForm] = useState<CreateFormState>(DEFAULT_FORM_STATE);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateForm = <K extends keyof CreateFormState>(
    key: K,
    value: CreateFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleStoryFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === "string") updateForm("storyText", text);
    };
    reader.readAsText(file);
  };

  const handleSubmit = () => {
    if (!form.storyText.trim()) return;
    setIsSubmitting(true);
    sessionStorage.setItem(
      "create-form",
      JSON.stringify({ ...form, styleReferenceFile: null }),
    );
    router.push("/create/loading");
  };

  const canSubmit = form.storyText.trim().length > 0 && !isSubmitting;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 transition-colors hover:text-violet-300"
      >
        <ArrowLeft className="h-4 w-4" />
        홈으로 돌아가기
      </Link>

      <div>
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
          <Wand2 className="h-3.5 w-3.5" />
          새 방탈출 만들기
        </div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          스토리 입력 &amp; 설정
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          스토리와 옵션을 설정하면 AI가 방탈출 초안을 생성합니다.
        </p>
      </div>

      <div className="space-y-8 rounded-2xl border border-white/5 bg-slate-900/30 p-6 backdrop-blur-sm sm:p-8">
        <ModeSelection
          value={form.mode}
          onChange={(mode) => updateForm("mode", mode)}
        />

        <StoryInput
          value={form.storyText}
          onChange={(text) => updateForm("storyText", text)}
          onFileUpload={handleStoryFileUpload}
        />

        <DetailOptions
          genre={form.genre}
          visualStyle={form.visualStyle}
          styleReferenceFile={form.styleReferenceFile}
          sceneCountLimit={form.sceneCountLimit}
          puzzleStyleLevel={form.puzzleStyleLevel}
          onGenreChange={(genre) => updateForm("genre", genre)}
          onVisualStyleChange={(style) => updateForm("visualStyle", style)}
          onStyleReferenceChange={(file) => updateForm("styleReferenceFile", file)}
          onSceneCountChange={(limit) => updateForm("sceneCountLimit", limit)}
          onPuzzleStyleChange={(level) => updateForm("puzzleStyleLevel", level)}
        />
      </div>

      <motion.button
        type="button"
        disabled={!canSubmit}
        whileHover={canSubmit ? { scale: 1.01 } : undefined}
        whileTap={canSubmit ? { scale: 0.99 } : undefined}
        onClick={handleSubmit}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 py-4 text-base font-bold text-white shadow-xl shadow-violet-500/25 transition-all hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
      >
        <Sparkles className="h-5 w-5" />
        AI로 방탈출 초안 생성하기
      </motion.button>

      {!form.storyText.trim() && (
        <p className="text-center text-xs text-slate-500">
          스토리를 입력하면 생성 버튼이 활성화됩니다.
        </p>
      )}
    </div>
  );
}

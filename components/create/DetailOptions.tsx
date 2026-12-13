"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { Check, ImagePlus } from "lucide-react";
import { GENRE_OPTIONS, SCENE_COUNT_OPTIONS, VISUAL_STYLE_OPTIONS } from "@/lib/create-options";
import type {
  GameGenre,
  SceneCountLimit,
  VisualStyle,
} from "@/types/create-form";
import { PuzzleStyleSlider } from "./PuzzleStyleSlider";

interface DetailOptionsProps {
  genre: GameGenre;
  visualStyle: VisualStyle;
  styleReferenceFile: File | null;
  sceneCountLimit: SceneCountLimit;
  puzzleStyleLevel: 1 | 2 | 3 | 4 | 5;
  onGenreChange: (genre: GameGenre) => void;
  onVisualStyleChange: (style: VisualStyle) => void;
  onStyleReferenceChange: (file: File | null) => void;
  onSceneCountChange: (limit: SceneCountLimit) => void;
  onPuzzleStyleChange: (level: 1 | 2 | 3 | 4 | 5) => void;
}

export function DetailOptions({
  genre,
  visualStyle,
  styleReferenceFile,
  sceneCountLimit,
  puzzleStyleLevel,
  onGenreChange,
  onVisualStyleChange,
  onStyleReferenceChange,
  onSceneCountChange,
  onPuzzleStyleChange,
}: DetailOptionsProps) {
  const styleFileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-2">
        <label htmlFor="genre" className="text-sm font-semibold text-white">
          장르
        </label>
        <select
          id="genre"
          value={genre}
          onChange={(e) => onGenreChange(e.target.value as GameGenre)}
          className="w-full rounded-xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-slate-200 focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
        >
          {GENRE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label htmlFor="scene-count" className="text-sm font-semibold text-white">
          씬 수 제한
        </label>
        <select
          id="scene-count"
          value={sceneCountLimit}
          onChange={(e) => onSceneCountChange(e.target.value as SceneCountLimit)}
          className="w-full rounded-xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-slate-200 focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
        >
          {SCENE_COUNT_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3 lg:col-span-2">
        <span className="text-sm font-semibold text-white">비주얼 스타일</span>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {VISUAL_STYLE_OPTIONS.map((option) => {
            const isSelected = visualStyle === option.id;
            return (
              <motion.button
                key={option.id}
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onVisualStyleChange(option.id)}
                className={`relative overflow-hidden rounded-xl border p-3 text-left transition-colors ${
                  isSelected
                    ? "border-violet-500/50 ring-2 ring-violet-500/30"
                    : "border-white/10 hover:border-white/20"
                }`}
              >
                <div
                  className={`mb-2 flex h-16 items-center justify-center rounded-lg bg-gradient-to-br ${option.gradient}`}
                >
                  <span className="text-2xl">{option.emoji}</span>
                </div>
                <span className="block text-xs font-semibold text-white">
                  {option.label}
                </span>
                <span className="mt-0.5 block text-[10px] text-slate-500">
                  {option.description}
                </span>
                {isSelected && (
                  <div className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-violet-500">
                    <Check className="h-3 w-3 text-white" />
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => styleFileInputRef.current?.click()}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-dashed border-white/15 bg-slate-900/30 px-4 py-3 text-left transition-colors hover:border-violet-500/30 hover:bg-violet-500/5"
        >
          <ImagePlus className="h-5 w-5 shrink-0 text-slate-400" />
          <div className="flex-1">
            <span className="block text-sm font-medium text-slate-300">
              이미지 첨부
            </span>
            <span className="text-xs text-slate-500">
              스타일 레퍼런스 또는 커스텀 에셋 업로드
            </span>
          </div>
          <input
            ref={styleFileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onStyleReferenceChange(e.target.files?.[0] ?? null)}
          />
          <span className="rounded-lg bg-white/5 px-3 py-1.5 text-xs font-medium text-violet-300">
            {styleReferenceFile ? styleReferenceFile.name : "파일 선택"}
          </span>
        </button>
      </div>

      <div className="lg:col-span-2">
        <PuzzleStyleSlider
          value={puzzleStyleLevel}
          onChange={onPuzzleStyleChange}
        />
      </div>
    </div>
  );
}

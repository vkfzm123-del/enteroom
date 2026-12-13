"use client";

import { motion } from "framer-motion";
import type { CreationMode } from "@/types/create-form";

interface ModeSelectionProps {
  value: CreationMode;
  onChange: (mode: CreationMode) => void;
}

const MODES: { id: CreationMode; title: string; description: string }[] = [
  {
    id: "original",
    title: "원문 그대로 제작",
    description: "입력한 스토리 텍스트를 엄격히 유지하며 씬으로 분할합니다.",
  },
  {
    id: "ai-enriched",
    title: "AI 각색 및 퍼즐 보완",
    description: "AI가 스토리를 풍부하게 각색하고, 퍼즐과 단서를 자연스럽게 추가합니다.",
  },
];

export function ModeSelection({ value, onChange }: ModeSelectionProps) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold text-white">제작 모드</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {MODES.map((mode) => {
          const isSelected = value === mode.id;
          return (
            <motion.label
              key={mode.id}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className={`relative flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors ${
                isSelected
                  ? "border-violet-500/50 bg-violet-500/10 shadow-lg shadow-violet-500/10"
                  : "border-white/10 bg-slate-900/40 hover:border-white/20"
              }`}
            >
              <input
                type="radio"
                name="creation-mode"
                value={mode.id}
                checked={isSelected}
                onChange={() => onChange(mode.id)}
                className="mt-1 h-4 w-4 shrink-0 accent-violet-500"
              />
              <div>
                <span className="block text-sm font-semibold text-white">
                  {mode.title}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-slate-400">
                  {mode.description}
                </span>
              </div>
              {isSelected && (
                <motion.div
                  layoutId="mode-indicator"
                  className="absolute right-3 top-3 h-2 w-2 rounded-full bg-violet-400"
                />
              )}
            </motion.label>
          );
        })}
      </div>
    </fieldset>
  );
}

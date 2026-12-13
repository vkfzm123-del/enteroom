"use client";

import { motion } from "framer-motion";
import { PUZZLE_STYLE_OPTIONS } from "@/lib/create-options";
import type { PuzzleStyleLevel } from "@/types/create-form";

interface PuzzleStyleSliderProps {
  value: PuzzleStyleLevel;
  onChange: (level: PuzzleStyleLevel) => void;
}

export function PuzzleStyleSlider({ value, onChange }: PuzzleStyleSliderProps) {
  const currentOption = PUZZLE_STYLE_OPTIONS.find((o) => o.level === value)!;
  const percentage = ((value - 1) / 4) * 100;

  return (
    <div className="space-y-4 rounded-xl border border-white/10 bg-slate-900/40 p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-white">
          퍼즐 &amp; 게임 스타일
        </span>
        <span className="rounded-full bg-violet-500/20 px-3 py-0.5 text-xs font-semibold text-violet-300">
          Lv.{value}
        </span>
      </div>

      <div className="relative pt-2">
        <div className="relative h-2 rounded-full bg-slate-800">
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-violet-600 to-indigo-500"
            animate={{ width: `${percentage}%` }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          />
        </div>

        <input
          type="range"
          min={1}
          max={5}
          step={1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value) as PuzzleStyleLevel)}
          className="absolute inset-0 h-2 w-full cursor-pointer opacity-0"
          aria-label="퍼즐 난이도"
        />

        <div className="mt-3 flex justify-between">
          {PUZZLE_STYLE_OPTIONS.map((option) => (
            <button
              key={option.level}
              type="button"
              onClick={() => onChange(option.level)}
              className={`flex flex-col items-center gap-1 transition-colors ${
                value === option.level ? "text-violet-300" : "text-slate-600 hover:text-slate-400"
              }`}
            >
              <motion.div
                animate={{
                  scale: value === option.level ? 1.3 : 1,
                  backgroundColor: value === option.level ? "#8b5cf6" : "#334155",
                }}
                className="h-2.5 w-2.5 rounded-full"
              />
              <span className="hidden text-[10px] font-medium sm:block">
                {option.level}
              </span>
            </button>
          ))}
        </div>
      </div>

      <motion.div
        key={value}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-lg bg-white/5 px-4 py-3"
      >
        <span className="text-sm font-semibold text-white">
          {currentOption.label}
        </span>
        <span className="ml-2 text-sm text-slate-400">
          — {currentOption.description}
        </span>
      </motion.div>
    </div>
  );
}

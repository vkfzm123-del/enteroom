"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  Cloud,
  Play,
  Rocket,
  Volume2,
} from "lucide-react";
import { BGM_OPTIONS } from "@/lib/editor-mock-data";
import type { BgmPreset } from "@/types/editor";

interface TopNavBarProps {
  gameTitle: string;
  lastSavedAt: Date;
  bgm: BgmPreset;
  onTitleChange: (title: string) => void;
  onBgmChange: (bgm: BgmPreset) => void;
}

export function TopNavBar({
  gameTitle,
  lastSavedAt,
  bgm,
  onTitleChange,
  onBgmChange,
}: TopNavBarProps) {
  const [bgmOpen, setBgmOpen] = useState(false);
  const [savedLabel, setSavedLabel] = useState("임시 저장됨");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSavedLabel("저장 중...");
    const timer = setTimeout(() => setSavedLabel("임시 저장됨"), 600);
    return () => clearTimeout(timer);
  }, [lastSavedAt, gameTitle, bgm]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setBgmOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentBgm = BGM_OPTIONS.find((o) => o.id === bgm);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/5 bg-slate-950/90 px-3 backdrop-blur-xl sm:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4">
        <Link
          href="/create"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 px-2 py-1.5 text-xs text-slate-400 transition-colors hover:border-white/20 hover:text-white sm:px-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">뒤로</span>
        </Link>

        <input
          type="text"
          value={gameTitle}
          onChange={(e) => onTitleChange(e.target.value)}
          className="min-w-0 flex-1 truncate rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-bold text-white transition-colors hover:border-white/10 focus:border-violet-500/40 focus:bg-slate-900/50 focus:outline-none sm:max-w-xs sm:text-base"
          placeholder="게임 제목"
        />

        <span className="hidden items-center gap-1 text-[10px] text-emerald-400/80 sm:inline-flex">
          <Cloud className="h-3 w-3" />
          {savedLabel}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setBgmOpen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-violet-500/30 hover:bg-violet-500/10 sm:gap-1.5 sm:px-3"
          >
            <Volume2 className="h-3.5 w-3.5 text-violet-400" />
            <span className="hidden sm:inline">BGM 설정</span>
            <ChevronDown className="h-3 w-3 text-slate-500" />
          </button>

          {bgmOpen && (
            <div className="absolute right-0 top-full z-50 mt-1 w-44 rounded-xl border border-white/10 bg-slate-900 py-1 shadow-xl">
              {BGM_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    onBgmChange(option.id);
                    setBgmOpen(false);
                  }}
                  className={`flex w-full px-3 py-2 text-left text-xs transition-colors hover:bg-violet-500/10 ${
                    bgm === option.id ? "text-violet-300" : "text-slate-300"
                  }`}
                >
                  {option.label}
                  {bgm === option.id && (
                    <span className="ml-auto text-violet-400">✓</span>
                  )}
                </button>
              ))}
              {currentBgm && (
                <p className="border-t border-white/5 px-3 py-2 text-[10px] text-slate-500">
                  현재: {currentBgm.label}
                </p>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-cyan-500/30 hover:bg-cyan-500/10 hover:text-cyan-200 sm:gap-1.5 sm:px-3"
        >
          <Play className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">테스트 플레이</span>
        </button>

        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-2 py-1.5 text-xs font-semibold text-white shadow-lg shadow-violet-500/20 transition-all hover:from-violet-500 hover:to-indigo-500 sm:gap-1.5 sm:px-3"
        >
          <Rocket className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">배포하기</span>
        </button>
      </div>
    </header>
  );
}

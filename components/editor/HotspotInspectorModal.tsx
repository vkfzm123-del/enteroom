"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Key, Lock, MessageSquare, Trash2, X } from "lucide-react";
import type { Hotspot, HotspotTriggerType, Scene } from "@/types/editor";

interface HotspotInspectorModalProps {
  hotspot: Hotspot;
  scenes: Scene[];
  activeSceneId: string;
  onClose: () => void;
  onUpdate: (updates: Partial<Hotspot>) => void;
  onDelete: () => void;
}

const TRIGGER_OPTIONS: {
  type: HotspotTriggerType;
  label: string;
  icon: typeof Key;
}[] = [
  { type: "go-to-scene", label: "씬 이동 (Go to Scene)", icon: Key },
  { type: "quiz-unlock", label: "퀴즈/자물쇠 해금", icon: Lock },
  { type: "show-dialogue", label: "대화/힌트 출력", icon: MessageSquare },
];

export function HotspotInspectorModal({
  hotspot,
  scenes,
  activeSceneId,
  onClose,
  onUpdate,
  onDelete,
}: HotspotInspectorModalProps) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
            <h3 className="text-sm font-bold text-white">핫스팟 인스펙터</h3>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4 p-5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-400">
                핫스팟 라벨
              </label>
              <input
                type="text"
                value={hotspot.label}
                onChange={(e) => onUpdate({ label: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white focus:border-violet-500/50 focus:outline-none"
              />
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-400">
                트리거 액션
              </span>
              <div className="space-y-2">
                {TRIGGER_OPTIONS.map(({ type, label, icon: Icon }) => (
                  <label
                    key={type}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${
                      hotspot.triggerType === type
                        ? "border-violet-500/50 bg-violet-500/10"
                        : "border-white/10 hover:border-white/20"
                    }`}
                  >
                    <input
                      type="radio"
                      name="trigger-type-modal"
                      checked={hotspot.triggerType === type}
                      onChange={() => onUpdate({ triggerType: type })}
                      className="accent-violet-500"
                    />
                    <Icon className="h-4 w-4 text-violet-400" />
                    <span className="text-xs text-white">{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {hotspot.triggerType === "go-to-scene" && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">
                  이동할 씬
                </label>
                <select
                  value={hotspot.targetSceneId ?? ""}
                  onChange={(e) => onUpdate({ targetSceneId: e.target.value })}
                  className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white focus:outline-none"
                >
                  <option value="">씬 선택...</option>
                  {scenes
                    .filter((s) => s.id !== activeSceneId)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        Scene {s.number}: {s.title}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {hotspot.triggerType === "quiz-unlock" && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-400">
                    퀴즈 질문
                  </label>
                  <textarea
                    value={hotspot.quizQuestion ?? ""}
                    onChange={(e) => onUpdate({ quizQuestion: e.target.value })}
                    rows={2}
                    className="w-full resize-none rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-400">
                    비밀번호 / 정답
                  </label>
                  <input
                    type="text"
                    value={hotspot.quizPassword ?? ""}
                    onChange={(e) => onUpdate({ quizPassword: e.target.value })}
                    placeholder="예: 1147"
                    className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-400">
                    힌트
                  </label>
                  <textarea
                    value={hotspot.hint ?? ""}
                    onChange={(e) => onUpdate({ hint: e.target.value })}
                    rows={2}
                    className="w-full resize-none rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-400">
                    해금 후 이동 씬
                  </label>
                  <select
                    value={hotspot.targetSceneId ?? ""}
                    onChange={(e) => onUpdate({ targetSceneId: e.target.value })}
                    className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white focus:outline-none"
                  >
                    <option value="">씬 선택...</option>
                    {scenes
                      .filter((s) => s.id !== activeSceneId)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          Scene {s.number}: {s.title}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            )}

            {hotspot.triggerType === "show-dialogue" && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">
                  출력 대사 / 힌트
                </label>
                <textarea
                  value={hotspot.dialogueText ?? ""}
                  onChange={(e) => onUpdate({ dialogueText: e.target.value })}
                  rows={3}
                  className="w-full resize-none rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="flex gap-2 border-t border-white/5 px-5 py-4">
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              삭제
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ml-auto rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500"
            >
              확인
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

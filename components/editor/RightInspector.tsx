"use client";

import {
  Key,
  Lock,
  MessageSquare,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import { BGM_OPTIONS, SFX_OPTIONS } from "@/lib/editor-mock-data";
import type {
  BgmPreset,
  Hotspot,
  HotspotTriggerType,
  Scene,
  SfxPreset,
} from "@/types/editor";

interface RightInspectorProps {
  scene: Scene;
  scenes: Scene[];
  selectedHotspot: Hotspot | null;
  onUpdateScene: (updates: Partial<Scene>) => void;
  onUpdateHotspot: (hotspotId: string, updates: Partial<Hotspot>) => void;
  onDeleteHotspot: (hotspotId: string) => void;
  onDeselectHotspot: () => void;
}

const TRIGGER_OPTIONS: {
  type: HotspotTriggerType;
  label: string;
  icon: typeof Key;
}[] = [
  { type: "go-to-scene", label: "씬 이동", icon: Key },
  { type: "quiz-unlock", label: "퀴즈/자물쇠 해금", icon: Lock },
  { type: "show-dialogue", label: "대화/힌트 출력", icon: MessageSquare },
];

export function RightInspector({
  scene,
  scenes,
  selectedHotspot,
  onUpdateScene,
  onUpdateHotspot,
  onDeleteHotspot,
  onDeselectHotspot,
}: RightInspectorProps) {
  return (
    <aside className="flex w-full flex-col overflow-hidden border-l border-white/5 bg-slate-950/60 lg:w-72 xl:w-80">
      <div className="border-b border-white/5 px-4 py-3">
        <h2 className="text-xs font-bold text-white">속성 패널</h2>
        <p className="text-[10px] text-slate-500">
          {selectedHotspot ? "핫스팟 편집 중" : "씬 설정"}
        </p>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <section className="space-y-3">
          <h3 className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-violet-400">
            씬 기본 설정
          </h3>

          <div>
            <label className="mb-1 block text-xs text-slate-400">씬 제목</label>
            <input
              type="text"
              value={scene.title}
              onChange={(e) => onUpdateScene({ title: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-xs text-white focus:border-violet-500/50 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">
              대사 / 스크립트
            </label>
            <textarea
              value={scene.dialogue}
              onChange={(e) => onUpdateScene({ dialogue: e.target.value })}
              rows={4}
              className="w-full resize-none rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-xs leading-relaxed text-white focus:border-violet-500/50 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">
              이미지 프롬프트
            </label>
            <textarea
              value={scene.imagePrompt}
              onChange={(e) => onUpdateScene({ imagePrompt: e.target.value })}
              rows={2}
              className="w-full resize-none rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-xs text-white focus:border-violet-500/50 focus:outline-none"
            />
            <button
              type="button"
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-violet-500/30 bg-violet-500/10 py-2 text-xs font-semibold text-violet-300 transition-colors hover:bg-violet-500/20"
            >
              <Sparkles className="h-3.5 w-3.5" />
              이미지 재생성
            </button>
          </div>
        </section>

        {selectedHotspot && (
          <section className="space-y-3 rounded-xl border border-violet-500/20 bg-violet-500/5 p-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                상호작용 설정
              </h3>
              <button
                type="button"
                onClick={onDeselectHotspot}
                className="text-[10px] text-slate-500 hover:text-slate-300"
              >
                닫기
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">
                핫스팟 라벨
              </label>
              <input
                type="text"
                value={selectedHotspot.label}
                onChange={(e) =>
                  onUpdateHotspot(selectedHotspot.id, { label: e.target.value })
                }
                className="w-full rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>

            <div>
              <span className="mb-2 block text-xs text-slate-400">
                트리거 액션
              </span>
              <div className="space-y-1.5">
                {TRIGGER_OPTIONS.map(({ type, label, icon: Icon }) => (
                  <label
                    key={type}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                      selectedHotspot.triggerType === type
                        ? "border-violet-500/40 bg-violet-500/10"
                        : "border-white/5 hover:border-white/15"
                    }`}
                  >
                    <input
                      type="radio"
                      name="trigger-type-panel"
                      checked={selectedHotspot.triggerType === type}
                      onChange={() =>
                        onUpdateHotspot(selectedHotspot.id, {
                          triggerType: type,
                        })
                      }
                      className="accent-violet-500"
                    />
                    <Icon className="h-3.5 w-3.5 text-violet-400" />
                    <span className="text-[11px] text-white">{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {selectedHotspot.triggerType === "go-to-scene" && (
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  이동할 씬
                </label>
                <select
                  value={selectedHotspot.targetSceneId ?? ""}
                  onChange={(e) =>
                    onUpdateHotspot(selectedHotspot.id, {
                      targetSceneId: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-xs text-white focus:outline-none"
                >
                  <option value="">씬 선택...</option>
                  {scenes
                    .filter((s) => s.id !== scene.id)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        Scene {s.number}: {s.title}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {selectedHotspot.triggerType === "quiz-unlock" && (
              <>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    퀴즈 질문
                  </label>
                  <textarea
                    value={selectedHotspot.quizQuestion ?? ""}
                    onChange={(e) =>
                      onUpdateHotspot(selectedHotspot.id, {
                        quizQuestion: e.target.value,
                      })
                    }
                    rows={2}
                    className="w-full resize-none rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    비밀번호 / 정답
                  </label>
                  <input
                    type="text"
                    value={selectedHotspot.quizPassword ?? ""}
                    onChange={(e) =>
                      onUpdateHotspot(selectedHotspot.id, {
                        quizPassword: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    힌트
                  </label>
                  <textarea
                    value={selectedHotspot.hint ?? ""}
                    onChange={(e) =>
                      onUpdateHotspot(selectedHotspot.id, {
                        hint: e.target.value,
                      })
                    }
                    rows={2}
                    className="w-full resize-none rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    해금 후 씬
                  </label>
                  <select
                    value={selectedHotspot.targetSceneId ?? ""}
                    onChange={(e) =>
                      onUpdateHotspot(selectedHotspot.id, {
                        targetSceneId: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="">씬 선택...</option>
                    {scenes
                      .filter((s) => s.id !== scene.id)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          Scene {s.number}: {s.title}
                        </option>
                      ))}
                  </select>
                </div>
              </>
            )}

            {selectedHotspot.triggerType === "show-dialogue" && (
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  출력 대사
                </label>
                <textarea
                  value={selectedHotspot.dialogueText ?? ""}
                  onChange={(e) =>
                    onUpdateHotspot(selectedHotspot.id, {
                      dialogueText: e.target.value,
                    })
                  }
                  rows={3}
                  className="w-full resize-none rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => onDeleteHotspot(selectedHotspot.id)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              핫스팟 삭제
            </button>
          </section>
        )}

        <section className="space-y-3">
          <h3 className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-violet-400">
            <Volume2 className="h-3 w-3" />
            사운드 설정
          </h3>

          <div>
            <label className="mb-1 block text-xs text-slate-400">BGM</label>
            <select
              value={scene.bgm}
              onChange={(e) =>
                onUpdateScene({ bgm: e.target.value as BgmPreset })
              }
              className="w-full rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-xs text-white focus:outline-none"
            >
              {BGM_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">
              클릭 SFX
            </label>
            <select
              value={scene.sfx}
              onChange={(e) =>
                onUpdateScene({ sfx: e.target.value as SfxPreset })
              }
              className="w-full rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-xs text-white focus:outline-none"
            >
              {SFX_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </section>
      </div>
    </aside>
  );
}

"use client";

import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import type { Scene } from "@/types/editor";

interface SceneTimelineProps {
  scenes: Scene[];
  activeSceneId: string;
  onSelectScene: (sceneId: string) => void;
  onAddScene: () => void;
}

export function SceneTimeline({
  scenes,
  activeSceneId,
  onSelectScene,
  onAddScene,
}: SceneTimelineProps) {
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {scenes.map((scene) => {
          const isActive = scene.id === activeSceneId;
          return (
            <motion.button
              key={scene.id}
              type="button"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => onSelectScene(scene.id)}
              className={`w-full rounded-xl border p-2 text-left transition-colors ${
                isActive
                  ? "border-violet-500/60 bg-violet-500/10 shadow-lg shadow-violet-500/10"
                  : "border-white/5 bg-slate-900/40 hover:border-white/15"
              }`}
            >
              <div
                className={`mb-2 flex h-16 items-center justify-center rounded-lg bg-gradient-to-br ${scene.backgroundGradient}`}
              >
                <span className="text-2xl">{scene.backgroundEmoji}</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${
                    isActive
                      ? "bg-violet-500 text-white"
                      : "bg-white/10 text-slate-400"
                  }`}
                >
                  {scene.number}
                </span>
                <span className="truncate text-xs font-semibold text-white">
                  {scene.title}
                </span>
              </div>
              <p className="mt-1 truncate text-[10px] text-slate-500">
                핫스팟 {scene.hotspots.length}개 · 에셋 {scene.props.length}개
              </p>
            </motion.button>
          );
        })}
      </div>

      <div className="border-t border-white/5 p-3">
        <button
          type="button"
          onClick={onAddScene}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-violet-500/30 bg-violet-500/5 py-2.5 text-xs font-semibold text-violet-300 transition-colors hover:border-violet-500/50 hover:bg-violet-500/10"
        >
          <Plus className="h-3.5 w-3.5" />
          ＋ 새 씬 추가
        </button>
      </div>
    </div>
  );
}

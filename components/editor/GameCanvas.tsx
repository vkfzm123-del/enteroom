"use client";

import { motion } from "framer-motion";
import { MapPin, MessageSquare } from "lucide-react";
import type { Hotspot, Scene, SceneProp } from "@/types/editor";

interface GameCanvasProps {
  scene: Scene;
  selectedHotspotId: string | null;
  onCanvasClick: (x: number, y: number) => void;
  onHotspotSelect: (hotspotId: string) => void;
}

function HotspotOverlay({
  hotspot,
  isSelected,
  onSelect,
}: {
  hotspot: Hotspot;
  isSelected: boolean;
  onSelect: () => void;
}) {
  if (hotspot.shape === "pin") {
    return (
      <motion.button
        type="button"
        style={{ left: `${hotspot.x}%`, top: `${hotspot.y}%` }}
        className="absolute z-10 -translate-x-1/2 -translate-y-full"
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        whileHover={{ scale: 1.1 }}
      >
        <span className="relative flex items-center justify-center">
          <span
            className={`absolute h-8 w-8 animate-ping rounded-full opacity-40 ${
              isSelected ? "bg-violet-400" : "bg-cyan-400"
            }`}
          />
          <span
            className={`relative flex h-7 w-7 items-center justify-center rounded-full border-2 shadow-lg ${
              isSelected
                ? "border-violet-300 bg-violet-600"
                : "border-cyan-300 bg-cyan-600"
            }`}
          >
            <MapPin className="h-3.5 w-3.5 text-white" />
          </span>
        </span>
        <span className="mt-0.5 block max-w-[80px] truncate text-center text-[9px] font-semibold text-white drop-shadow-md">
          {hotspot.label}
        </span>
      </motion.button>
    );
  }

  return (
    <motion.button
      type="button"
      style={{
        left: `${hotspot.x}%`,
        top: `${hotspot.y}%`,
        width: `${hotspot.width}%`,
        height: `${hotspot.height}%`,
      }}
      className={`absolute z-10 rounded-lg border-2 transition-colors ${
        isSelected
          ? "border-violet-400 bg-violet-500/25 shadow-lg shadow-violet-500/20"
          : "border-cyan-400/60 bg-cyan-500/15 hover:border-cyan-300 hover:bg-cyan-500/25"
      }`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      whileHover={{ scale: 1.02 }}
    >
      <span className="absolute -top-5 left-0 max-w-full truncate text-[9px] font-semibold text-white drop-shadow-md">
        {hotspot.label}
      </span>
    </motion.button>
  );
}

function PropOverlay({ prop }: { prop: SceneProp }) {
  return (
    <div
      style={{ left: `${prop.x}%`, top: `${prop.y}%` }}
      className="pointer-events-none absolute z-[5] -translate-x-1/2 -translate-y-1/2"
    >
      <span className="text-3xl drop-shadow-lg">{prop.emoji}</span>
    </div>
  );
}

export function GameCanvas({
  scene,
  selectedHotspotId,
  onCanvasClick,
  onHotspotSelect,
}: GameCanvasProps) {
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    onCanvasClick(x, y);
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden p-3 sm:p-4">
      <div className="mb-2 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-medium text-violet-400">
            Scene {scene.number}
          </span>
          <h2 className="text-sm font-bold text-white sm:text-base">{scene.title}</h2>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-400">
          캔버스 클릭 → 핫스팟 추가
        </span>
      </div>

      <div className="relative mx-auto w-full max-w-4xl">
        <div
          className="relative aspect-video w-full cursor-crosshair overflow-hidden rounded-xl border border-white/10 shadow-2xl shadow-black/40"
          onClick={handleCanvasClick}
        >
          <div
            className={`absolute inset-0 bg-gradient-to-br ${scene.backgroundGradient}`}
          >
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-7xl opacity-30 sm:text-8xl">
                {scene.backgroundEmoji}
              </span>
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
            {scene.imagePrompt && (
              <p className="absolute left-3 top-3 z-[6] max-w-[80%] truncate rounded-md border border-white/10 bg-black/40 px-2 py-1 text-[9px] text-slate-300">
                {scene.imagePrompt}
              </p>
            )}
          </div>

          {scene.props.map((prop) => (
            <PropOverlay key={prop.id} prop={prop} />
          ))}

          {scene.hotspots.map((hotspot) => (
            <HotspotOverlay
              key={hotspot.id}
              hotspot={hotspot}
              isSelected={selectedHotspotId === hotspot.id}
              onSelect={() => onHotspotSelect(hotspot.id)}
            />
          ))}

          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/70 to-transparent px-4 pb-4 pt-10">
            <div className="flex items-start gap-2">
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/30">
                <MessageSquare className="h-3 w-3 text-violet-300" />
              </div>
              <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">
                {scene.dialogue || "대사를 입력하세요..."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

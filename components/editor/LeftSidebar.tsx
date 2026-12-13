"use client";

import { Film, ImageIcon } from "lucide-react";
import type { SidebarTab } from "@/types/editor";
import { AssetLibrary } from "./AssetLibrary";
import { SceneTimeline } from "./SceneTimeline";
import type { BackgroundAsset, PropAsset, Scene } from "@/types/editor";

interface LeftSidebarProps {
  tab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  scenes: Scene[];
  activeSceneId: string;
  onSelectScene: (sceneId: string) => void;
  onAddScene: () => void;
  onApplyBackground: (asset: BackgroundAsset) => void;
  onAddProp: (asset: PropAsset) => void;
}

const TABS: { id: SidebarTab; label: string; icon: typeof Film }[] = [
  { id: "scenes", label: "씬 목록", icon: Film },
  { id: "assets", label: "에셋 라이브러리", icon: ImageIcon },
];

export function LeftSidebar({
  tab,
  onTabChange,
  scenes,
  activeSceneId,
  onSelectScene,
  onAddScene,
  onApplyBackground,
  onAddProp,
}: LeftSidebarProps) {
  return (
    <aside className="flex w-full flex-col border-r border-white/5 bg-slate-950/60 lg:w-56 xl:w-64">
      <div className="flex border-b border-white/5">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            className={`flex flex-1 items-center justify-center gap-1 px-2 py-2.5 text-[10px] font-semibold transition-colors sm:text-xs ${
              tab === id
                ? "border-b-2 border-violet-500 text-violet-300"
                : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {tab === "scenes" ? (
        <SceneTimeline
          scenes={scenes}
          activeSceneId={activeSceneId}
          onSelectScene={onSelectScene}
          onAddScene={onAddScene}
        />
      ) : (
        <AssetLibrary
          onApplyBackground={onApplyBackground}
          onAddProp={onAddProp}
        />
      )}
    </aside>
  );
}

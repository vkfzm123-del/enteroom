"use client";

import { motion } from "framer-motion";
import { BACKGROUND_ASSETS, PROP_ASSETS } from "@/lib/editor-mock-data";
import type { BackgroundAsset, PropAsset } from "@/types/editor";

interface AssetLibraryProps {
  onApplyBackground: (asset: BackgroundAsset) => void;
  onAddProp: (asset: PropAsset) => void;
}

export function AssetLibrary({ onApplyBackground, onAddProp }: AssetLibraryProps) {
  return (
    <div className="flex-1 overflow-y-auto p-3">
      <section className="mb-5">
        <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          배경 이미지
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {BACKGROUND_ASSETS.map((asset) => (
            <motion.button
              key={asset.id}
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onApplyBackground(asset)}
              className="overflow-hidden rounded-lg border border-white/10 transition-colors hover:border-violet-500/40"
            >
              <div
                className={`flex h-14 items-center justify-center bg-gradient-to-br ${asset.gradient}`}
              >
                <span className="text-xl">{asset.emoji}</span>
              </div>
              <p className="truncate px-1.5 py-1 text-[10px] font-medium text-slate-300">
                {asset.label}
              </p>
            </motion.button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          소품 아이콘
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {PROP_ASSETS.map((asset) => (
            <motion.button
              key={asset.id}
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onAddProp(asset)}
              className="flex flex-col items-center gap-1 rounded-lg border border-white/10 bg-slate-900/40 p-2 transition-colors hover:border-violet-500/40 hover:bg-violet-500/5"
            >
              <span className="text-xl">{asset.emoji}</span>
              <span className="text-[9px] text-slate-400">{asset.label}</span>
            </motion.button>
          ))}
        </div>
      </section>

      <p className="mt-4 text-[10px] leading-relaxed text-slate-600">
        배경 클릭 → 활성 씬 배경 변경
        <br />
        소품 클릭 → 캔버스에 추가
      </p>
    </div>
  );
}

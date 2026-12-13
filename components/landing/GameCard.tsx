"use client";

import { motion } from "framer-motion";
import { Play, User } from "lucide-react";
import type { EscapeRoomGame } from "@/types/game";

interface GameCardProps {
  game: EscapeRoomGame;
  index: number;
}

export function GameCard({ game, index }: GameCardProps) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
      whileHover={{ y: -4 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-white/5 bg-slate-900/60 shadow-xl shadow-black/20 backdrop-blur-sm transition-colors hover:border-violet-500/20 hover:bg-slate-900/80"
    >
      <div
        className={`relative flex h-40 items-center justify-center bg-gradient-to-br ${game.thumbnailGradient}`}
      >
        <span className="text-5xl drop-shadow-lg transition-transform duration-300 group-hover:scale-110">
          {game.thumbnailEmoji}
        </span>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
        <span className="absolute left-3 top-3 rounded-md bg-black/40 px-2 py-0.5 text-xs font-semibold text-violet-200 backdrop-blur-sm">
          {game.genreTag}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-lg font-bold text-white transition-colors group-hover:text-violet-200">
          {game.title}
        </h3>

        <div className="mt-2 flex items-center gap-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            <User className="h-3.5 w-3.5" />
            {game.creatorName}
          </span>
          <span className="h-1 w-1 rounded-full bg-slate-600" />
          <span>{game.playCount.toLocaleString()}회 플레이</span>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 py-2.5 text-sm font-semibold text-violet-200 transition-colors hover:border-violet-400/50 hover:bg-violet-500/20"
        >
          <Play className="h-4 w-4 fill-current" />
          플레이 하기
        </motion.button>
      </div>
    </motion.article>
  );
}

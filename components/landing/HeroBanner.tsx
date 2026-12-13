"use client";

import { motion } from "framer-motion";
import { Sparkles, Zap } from "lucide-react";

export function HeroBanner() {
  return (
    <section className="relative overflow-hidden px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative mx-auto max-w-4xl text-center"
      >
        <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl md:text-5xl lg:text-6xl">
          <span className="bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text text-transparent">
            누구나 쉽게 만드는
          </span>
          <br />
          <span className="text-white">나만의 방탈출 &amp; 대화형 스토리</span>
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
          당신의 상상력을 실현해보세요.
          <br className="hidden sm:block" />
          흥미진진한 이야기를 만들고 공유하세요.
        </p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm text-slate-500"
        >
          <span className="inline-flex items-center gap-1.5">
            <Zap className="h-4 w-4 text-amber-400" />
            평균 생성 시간 10분
          </span>
          <span className="hidden h-1 w-1 rounded-full bg-slate-600 sm:block" />
          <span>6,000+ 게임 플레이</span>
          <span className="hidden h-1 w-1 rounded-full bg-slate-600 sm:block" />
          <span>무료로 시작</span>
        </motion.div>
      </motion.div>
    </section>
  );
}
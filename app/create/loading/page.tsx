'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoadingPage() {
  const router = useRouter();
  const [progress, setProgress] = useState(10);
  const [statusText, setStatusText] = useState('스토리 및 퍼즐 구조를 분석하는 중...');

  useEffect(() => {
    const rawConfig = sessionStorage.getItem('story_creation_config');
    if (!rawConfig) {
      router.push('/create');
      return;
    }

    const config = JSON.parse(rawConfig);

    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        if (prev === 30) setStatusText('Gemini AI가 방탈출 씬과 퍼즐을 디자인하는 중...');
        if (prev === 60) setStatusText('단서 모달 및 자물쇠 기믹을 구성하는 중...');
        return prev + 10;
      });
    }, 800);

    fetch('/api/generate-story', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    })
      .then((res) => {
        if (!res.ok) throw new Error('생성 실패');
        return res.json();
      })
      .then((data) => {
        clearInterval(progressInterval);
        setProgress(100);
        setStatusText('생성 완료! 에디터로 이동합니다.');
        sessionStorage.setItem('story_result', JSON.stringify(data));
        setTimeout(() => {
          router.push('/editor');
        }, 600);
      })
      .catch((err) => {
        clearInterval(progressInterval);
        alert('AI 스토리 생성 중 오류가 발생했습니다: ' + err.message);
        router.push('/create');
      });

    return () => clearInterval(progressInterval);
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl space-y-6">
        <div className="animate-spin text-indigo-500 text-4xl font-bold mx-auto w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full" />
        
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-white">AI 방탈출 생성 중...</h2>
          <p className="text-xs text-slate-400">{statusText}</p>
        </div>

        <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden border border-slate-700">
          <div
            className="bg-indigo-600 h-full transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="text-xs text-indigo-400 font-mono font-bold">{progress}%</p>
      </div>
    </div>
  );
}
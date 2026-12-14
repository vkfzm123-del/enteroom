'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export function Header() {
  const [user, setUser] = useState<{
    id: string;
    email?: string;
    nickname?: string;
  } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUser({
          id: data.user.id,
          email: data.user.email,
          nickname: data.user.user_metadata?.nickname,
        });
      }
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email,
          nickname: session.user.user_metadata?.nickname,
        });
      } else {
        setUser(null);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/mypage`,
        });
        if (error) throw error;
        setMessage({
          type: 'success',
          text: '비밀번호 재설정 링크를 이메일로 보냈습니다. 메일함을 확인해 주세요!',
        });
      } else if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { nickname: nickname.trim() || email.trim().split('@')[0] || '제작자' },
          },
        });
        if (error) throw error;
        setModalOpen(false);
        setPassword('');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        setModalOpen(false);
        setPassword('');
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : '요청 처리 중 오류가 발생했습니다.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="ENTEROOM"
              className="h-9 w-9 rounded-xl object-contain"
            />
            <div>
              <span className="block text-sm font-extrabold tracking-tight text-white">
                ENTEROOM
              </span>
              <span className="block text-[10px] text-slate-400">
                Story &amp; Puzzle Studio
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/guide"
              className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition"
            >
              📖 이용가이드
            </Link>
            {user ? (
              <>
                <Link
                  href="/mypage"
                  className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition"
                >
                  👤 마이페이지
                </Link>
                <button
                  type="button"
                  onClick={() => supabase.auth.signOut()}
                  className="hidden sm:inline-block rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-400 hover:text-white transition"
                >
                  로그아웃
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setMessage(null);
                  setModalOpen(true);
                }}
                className="rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/10 transition"
              >
                로그인
              </button>
            )}

            <Link
              href="/editor"
              className="rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-500 transition"
            >
              + 새로 만들기
            </Link>
          </div>
        </div>
      </header>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {mode === 'login'
                  ? '🔐 로그인'
                  : mode === 'signup'
                  ? '✨ 회원가입'
                  : '🔑 비밀번호 찾기'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-sm text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signup' && (
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="제작자 닉네임"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="이메일 주소"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
              />
              {mode !== 'reset' && (
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="비밀번호 (6자 이상)"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
                />
              )}

              {message && (
                <p
                  className={`rounded-lg border p-2.5 text-xs ${
                    message.type === 'success'
                      ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                      : 'border-rose-500/40 bg-rose-950/40 text-rose-300'
                  }`}
                >
                  {message.text}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-500 disabled:opacity-60"
              >
                {loading
                  ? '처리 중...'
                  : mode === 'login'
                  ? '로그인'
                  : mode === 'signup'
                  ? '회원가입'
                  : '재설정 메일 보내기'}
              </button>
            </form>

            <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
              <button
                type="button"
                onClick={() => {
                  setMessage(null);
                  setMode(mode === 'signup' ? 'login' : 'signup');
                }}
                className="hover:text-sky-300 underline"
              >
                {mode === 'signup' ? '로그인으로 돌아가기' : '회원가입'}
              </button>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setMessage(null);
                    setMode('reset');
                  }}
                  className="hover:text-amber-300 underline"
                >
                  비밀번호를 잊으셨나요?
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
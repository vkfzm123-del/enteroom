'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

// ============================================================================
// Types & Interfaces
// ============================================================================
type PinType = 'clue' | 'lock' | 'move';

interface Pin {
  id: string;
  name: string;
  type: PinType;
  x: number; // Percentage (0 ~ 100) relative to background stage width
  y: number; // Percentage (0 ~ 100) relative to background stage height
  description: string;
  // Clue Pin specific
  popupImageUrl?: string;
  // Lock Pin specific
  quizQuestion?: string;
  quizAnswer?: string;
  hint?: string;
  unlockMessage?: string;
  isEnding?: boolean;
  endingCouponCode?: string;
  endingCtaLabel?: string;
  endingCtaUrl?: string;
  // Move Pin specific
  targetSceneId?: string;
  // Pin Sound Effect (SFX) for Clue, Lock, Move
  soundUrl?: string;
  soundTitle?: string;
}

type SceneType = 'explore' | 'story';
type StoryEndType = 'next' | 'choices' | 'ending';
type OverlayPosition =
  | 'left'
  | 'center'
  | 'right'
  | 'top-left'
  | 'top-center'
  | 'top-right';
type OverlaySize = 'sm' | 'md' | 'lg';
type OverlayStyle = 'standing' | 'card';

interface StoryDialogue {
  id: string;
  speaker?: string;
  text: string;
  overlayImageUrl?: string;
  hideOverlay?: boolean;
  overlayPosition?: OverlayPosition;
  overlaySize?: OverlaySize;
  overlayStyle?: OverlayStyle;
  soundUrl?: string;
  soundTitle?: string;
}

interface StoryChoice {
  id: string;
  label: string;
  targetSceneId?: string;
}

interface Scene {
  id: string;
  title: string;
  sceneType?: SceneType;
  backgroundUrl: string;
  hint?: string;
  bgmUrl?: string;
  bgmTitle?: string;
  pins: Pin[];
  dialogues?: StoryDialogue[];
  storyEndType?: StoryEndType;
  nextSceneId?: string;
  nextButtonLabel?: string;
  choices?: StoryChoice[];
  endingTitle?: string;
  endingEmoji?: string;
  endingMessage?: string;
  endingCouponCode?: string;
  endingCtaLabel?: string;
  endingCtaUrl?: string;
  dialogueTheme?: 'white' | 'dark';
}

interface ResolvedOverlay {
  url: string;
  position: OverlayPosition;
  size: OverlaySize;
  style: OverlayStyle;
}

interface AutosaveDraft {
  savedAt: string;
  roomTitle: string;
  roomDescription: string;
  roomGenre: string;
  roomDifficulty: '쉬움' | '보통' | '어려움';
  isPublicGame: boolean;
  scenes: Scene[];
}

const resolveOverlayAtDialogueIndex = (
  dialogues: StoryDialogue[] | undefined,
  targetIdx: number
): ResolvedOverlay | null => {
  if (!dialogues || dialogues.length === 0) return null;
  const maxIdx = Math.min(targetIdx, dialogues.length - 1);
  let url = '';
  let position: OverlayPosition = 'center';
  let size: OverlaySize = 'md';
  let style: OverlayStyle = 'standing';
  for (let i = 0; i <= maxIdx; i++) {
    const d = dialogues[i];
    if (d.hideOverlay) {
      url = '';
      position = 'center';
      size = 'md';
      style = 'standing';
    } else if (d.overlayImageUrl) {
      url = d.overlayImageUrl;
      if (d.overlayPosition) position = d.overlayPosition;
      if (d.overlaySize) size = d.overlaySize;
      if (d.overlayStyle) style = d.overlayStyle;
    } else if (url) {
      if (d.overlayPosition) position = d.overlayPosition;
      if (d.overlaySize) size = d.overlaySize;
      if (d.overlayStyle) style = d.overlayStyle;
    }
  }
  return url ? { url, position, size, style } : null;
};

const getOverlayPositionClass = (pos: OverlayPosition) => {
  if (pos === 'left' || pos === 'top-left') return 'left-3 sm:left-6';
  if (pos === 'right' || pos === 'top-right') return 'right-3 sm:right-6';
  return 'left-1/2 -translate-x-1/2';
};

const getOverlayVerticalClass = (pos: OverlayPosition, style: OverlayStyle) => {
  if (pos.startsWith('top-')) return 'top-3 sm:top-4';
  return style === 'card' ? 'top-1/2 -translate-y-1/2' : 'bottom-0';
};

const getOverlaySizeClass = (size: OverlaySize, style: OverlayStyle) => {
  if (style === 'card') {
    if (size === 'sm') return 'h-[44%]';
    if (size === 'lg') return 'h-[68%]';
    return 'h-[56%]';
  }
  if (size === 'sm') return 'h-[54%]';
  if (size === 'lg') return 'h-[88%]';
  return 'h-[72%]';
};

interface MediaAsset {
  id: string;
  title: string;
  category: 'background' | 'clue' | 'audio';
  audioSubType?: 'bgm' | 'sfx';
  tag: string;
  url: string;
}

type ResizingPanelType = 'left' | 'right' | 'bottom' | null;

const DEFAULT_BGM_PRESETS = [
  { url: '/audio/bgm/bgm-mystery.mp3', title: '🔍 추리·미스터리 (기본 BGM)' },
  { url: '/audio/bgm/bgm-horror.mp3', title: '👻 공포·스릴러 (기본 BGM)' },
  { url: '/audio/bgm/bgm-comedy.mp3', title: '😄 유머·일상 (기본 BGM)' },
  { url: '/audio/bgm/bgm-fantasy.mp3', title: '✨ 판타지·SF (기본 BGM)' },
  { url: '/audio/bgm/bgm-tension.mp3', title: '⏱️ 긴박·긴장감 (기본 BGM)' },
];

const DEFAULT_SFX_PRESETS = [
  { url: '/audio/sfx/sfx-paper.mp3', title: '📄 종이/쪽지 펼치는 소리' },
  { url: '/audio/sfx/sfx-clue.mp3', title: '✨ 단서 발견 소리' },
  { url: '/audio/sfx/sfx-drawer.mp3', title: '🗄️ 서랍/상자 여는 소리' },
  { url: '/audio/sfx/sfx-keypad.mp3', title: '🔢 도어락/키패드 버튼음' },
  { url: '/audio/sfx/sfx-unlock.mp3', title: '🔓 자물쇠 열리는 소리' },
  { url: '/audio/sfx/sfx-error.mp3', title: '❌ 비밀번호 오답 소리' },
  { url: '/audio/sfx/sfx-door.mp3', title: '🚪 낡은 문 끼익 소리' },
  { url: '/audio/sfx/sfx-footsteps.mp3', title: '👣 발소리 (방 이동)' },
  { url: '/audio/sfx/sfx-scare.mp3', title: '😱 깜짝 공포 연출음' },
  { url: '/audio/sfx/sfx-clear.mp3', title: '🎉 탈출 성공 팡파르' },
];

const STARTER_TEMPLATES: {
  id: string;
  badge: string;
  name: string;
  summary: string;
  title: string;
  genre: string;
  difficulty: '쉬움' | '보통' | '어려움';
  description: string;
  scenes: Scene[];
}[] = [
  {
    id: 'prank-friend',
    badge: '2씬 · 유머',
    name: '🎁 친구 골탕 먹이기 뼈대',
    summary: '친구만 아는 별명·기념일로 잠금을 풀게 하는 2씬 구조',
    title: '[여기에 친구 이름]의 방 탈출하기',
    genre: '유머·일상',
    difficulty: '쉬움',
    description: '우리만 아는 추억과 TMI를 모아야 탈출할 수 있는 초단편 방탈출!',
    scenes: [
      {
        id: 'tpl-prank-s1',
        title: '씬 1 (단서 방)',
        backgroundUrl: '',
        hint: '화면 속 단서 2개를 눌러 비밀번호 힌트를 모아보세요!',
        bgmUrl: '/audio/bgm/bgm-comedy.mp3',
        bgmTitle: '😄 유머·일상 (기본 BGM)',
        pins: [
          {
            id: 'tpl-prank-p1',
            name: '수상한 메모',
            type: 'clue',
            x: 32,
            y: 52,
            description: '여기에 첫 번째 단서를 적어주세요! (예: "내가 제일 좋아하는 음식 이름 + 네 생일 월일 4자리")',
            soundUrl: '/audio/sfx/sfx-paper.mp3',
            soundTitle: '📄 종이/쪽지 펼치는 소리',
          },
          {
            id: 'tpl-prank-p2',
            name: '출입문으로 이동',
            type: 'move',
            x: 78,
            y: 45,
            description: '다음 방으로 이동합니다.',
            targetSceneId: 'tpl-prank-s2',
            soundUrl: '/audio/sfx/sfx-footsteps.mp3',
            soundTitle: '👣 발소리 (방 이동)',
          },
        ],
      },
      {
        id: 'tpl-prank-s2',
        title: '씬 2 (탈출 문)',
        backgroundUrl: '',
        hint: '씬 1에서 본 단서를 조합해 자물쇠를 풀어보세요!',
        bgmUrl: '/audio/bgm/bgm-comedy.mp3',
        bgmTitle: '😄 유머·일상 (기본 BGM)',
        pins: [
          {
            id: 'tpl-prank-p3',
            name: '최종 도어락',
            type: 'lock',
            x: 68,
            y: 50,
            description: '잠긴 출입문 도어락이다.',
            quizQuestion: '여기에 퀴즈 질문을 입력하세요 (예: 떡볶이0512)',
            quizAnswer: '0512',
            hint: '여기에 문제 힌트를 입력하세요.',
            unlockMessage: '탈출 성공! 축하한다 친구야 ㅋㅋ',
            isEnding: true,
            soundUrl: '/audio/sfx/sfx-keypad.mp3',
            soundTitle: '🔢 도어락/키패드 버튼음',
          },
          {
            id: 'tpl-prank-p4',
            name: '이전 방으로',
            type: 'move',
            x: 15,
            y: 85,
            description: '씬 1로 돌아갑니다.',
            targetSceneId: 'tpl-prank-s1',
            soundUrl: '/audio/sfx/sfx-footsteps.mp3',
            soundTitle: '👣 발소리 (방 이동)',
          },
        ],
      },
    ],
  },
  {
    id: 'couple-letter',
    badge: '2씬 · 기념일',
    name: '💌 커플·생일 편지 뼈대',
    summary: '보물상자를 열면 진심이 담긴 편지가 나오는 감동 이벤트용',
    title: '우리만의 비밀 상자 열기',
    genre: '기타',
    difficulty: '쉬움',
    description: '우리가 처음 만난 날부터 오늘까지의 기억을 따라 비밀 상자를 열어보세요.',
    scenes: [
      {
        id: 'tpl-love-s1',
        title: '씬 1 (추억의 공간)',
        backgroundUrl: '',
        hint: '사진과 메모를 눌러 비밀번호 숫자를 찾아보세요.',
        bgmUrl: '/audio/bgm/bgm-fantasy.mp3',
        bgmTitle: '✨ 판타지·SF (기본 BGM)',
        pins: [
          {
            id: 'tpl-love-p1',
            name: '첫 번째 쪽지',
            type: 'clue',
            x: 35,
            y: 55,
            description: '우리가 처음 만난 날짜 4자리를 기억해 봐! (예: 0914)',
            soundUrl: '/audio/sfx/sfx-paper.mp3',
            soundTitle: '📄 종이/쪽지 펼치는 소리',
          },
          {
            id: 'tpl-love-p2',
            name: '선물 상자 쪽으로',
            type: 'move',
            x: 75,
            y: 50,
            description: '상자 앞으로 이동합니다.',
            targetSceneId: 'tpl-love-s2',
            soundUrl: '/audio/sfx/sfx-footsteps.mp3',
            soundTitle: '👣 발소리 (방 이동)',
          },
        ],
      },
      {
        id: 'tpl-love-s2',
        title: '씬 2 (비밀 선물 상자)',
        backgroundUrl: '',
        hint: '우리의 특별한 날짜 4자리를 입력해 보세요!',
        bgmUrl: '/audio/bgm/bgm-fantasy.mp3',
        bgmTitle: '✨ 판타지·SF (기본 BGM)',
        pins: [
          {
            id: 'tpl-love-p3',
            name: '비밀 편지 상자',
            type: 'lock',
            x: 50,
            y: 55,
            description: '자물쇠로 잠긴 선물 상자.',
            quizQuestion: '비밀번호 4자리를 입력해 주세요.',
            quizAnswer: '0914',
            hint: '우리가 처음 만난 날! (MM/DD)',
            unlockMessage: '상자가 열렸어! 항상 고맙고 사랑해 ❤️ (여기에 진심 편지를 길게 적어보세요!)',
            isEnding: true,
            soundUrl: '/audio/sfx/sfx-clue.mp3',
            soundTitle: '✨ 단서 발견 소리',
          },
          {
            id: 'tpl-love-p4',
            name: '돌아가기',
            type: 'move',
            x: 15,
            y: 85,
            description: '씬 1로 돌아갑니다.',
            targetSceneId: 'tpl-love-s1',
            soundUrl: '/audio/sfx/sfx-footsteps.mp3',
            soundTitle: '👣 발소리 (방 이동)',
          },
        ],
      },
    ],
  },
  {
    id: 'mystery-3scene',
    badge: '3씬 · 추리',
    name: '🔍 정통 3씬 추리 입문 뼈대',
    summary: '중간 자물쇠 1개 + 최종 탈출 자물쇠 1개가 연결된 정석 구조',
    title: '비밀의 방 탈출 (초안)',
    genre: '추리·미스터리',
    difficulty: '보통',
    description: '단서를 모아 중간 서랍을 열고, 최종 비밀 문을 해제해 탈출하세요!',
    scenes: [
      {
        id: 'tpl-mys-s1',
        title: '씬 1 (시작의 방)',
        backgroundUrl: '',
        hint: '단서를 확인하고 중간 서랍(정답: 123)을 연 뒤 씬 3으로 가세요.',
        bgmUrl: '/audio/bgm/bgm-mystery.mp3',
        bgmTitle: '🔍 추리·미스터리 (기본 BGM)',
        pins: [
          {
            id: 'tpl-mys-p1',
            name: '기본 단서',
            type: 'clue',
            x: 30,
            y: 50,
            description: '여기에 중간 자물쇠 비밀번호 힌트를 적으세요. (예: 서랍 비밀번호는 123)',
            soundUrl: '/audio/sfx/sfx-paper.mp3',
            soundTitle: '📄 종이/쪽지 펼치는 소리',
          },
          {
            id: 'tpl-mys-p2',
            name: '중간 서랍 자물쇠',
            type: 'lock',
            x: 52,
            y: 65,
            description: '작은 자물쇠가 걸려 있다.',
            quizQuestion: '서랍 비밀번호를 입력하세요.',
            quizAnswer: '123',
            hint: '첫 번째 단서를 확인해 보세요.',
            unlockMessage: '서랍 안에서 최종 문 코드 [7777]이 적힌 쪽지를 찾았다!',
            isEnding: false,
            soundUrl: '/audio/sfx/sfx-drawer.mp3',
            soundTitle: '🗄️ 서랍/상자 여는 소리',
          },
          {
            id: 'tpl-mys-p3',
            name: '복도로 이동',
            type: 'move',
            x: 80,
            y: 45,
            description: '씬 2로 이동합니다.',
            targetSceneId: 'tpl-mys-s2',
            soundUrl: '/audio/sfx/sfx-door.mp3',
            soundTitle: '🚪 낡은 문 끼익 소리',
          },
        ],
      },
      {
        id: 'tpl-mys-s2',
        title: '씬 2 (조사 공간)',
        backgroundUrl: '',
        hint: '주변을 둘러보고 최종 문(씬 3)으로 이동하세요.',
        bgmUrl: '/audio/bgm/bgm-mystery.mp3',
        bgmTitle: '🔍 추리·미스터리 (기본 BGM)',
        pins: [
          {
            id: 'tpl-mys-p4',
            name: '추가 단서',
            type: 'clue',
            x: 45,
            y: 45,
            description: '여기에 추가 단서나 배경 스토리를 적어보세요.',
            soundUrl: '/audio/sfx/sfx-clue.mp3',
            soundTitle: '✨ 단서 발견 소리',
          },
          {
            id: 'tpl-mys-p5',
            name: '탈출 문으로 이동',
            type: 'move',
            x: 80,
            y: 50,
            description: '씬 3으로 이동합니다.',
            targetSceneId: 'tpl-mys-s3',
            soundUrl: '/audio/sfx/sfx-footsteps.mp3',
            soundTitle: '👣 발소리 (방 이동)',
          },
          {
            id: 'tpl-mys-p6',
            name: '시작 방으로',
            type: 'move',
            x: 15,
            y: 85,
            description: '씬 1로 돌아갑니다.',
            targetSceneId: 'tpl-mys-s1',
            soundUrl: '/audio/sfx/sfx-footsteps.mp3',
            soundTitle: '👣 발소리 (방 이동)',
          },
        ],
      },
      {
        id: 'tpl-mys-s3',
        title: '씬 3 (최종 탈출 문)',
        backgroundUrl: '',
        hint: '씬 1 서랍에서 얻은 최종 비밀번호를 입력하세요.',
        bgmUrl: '/audio/bgm/bgm-tension.mp3',
        bgmTitle: '⏱️ 긴박·긴장감 (기본 BGM)',
        pins: [
          {
            id: 'tpl-mys-p7',
            name: '최종 탈출 자물쇠',
            type: 'lock',
            x: 50,
            y: 50,
            description: '굳게 잠긴 탈출 문이다.',
            quizQuestion: '최종 탈출 코드 4자리를 입력하세요.',
            quizAnswer: '7777',
            hint: '씬 1 중간 서랍을 먼저 열어보세요.',
            unlockMessage: '철컥! 문이 열리고 탈출에 성공했습니다!',
            isEnding: true,
            soundUrl: '/audio/sfx/sfx-keypad.mp3',
            soundTitle: '🔢 도어락/키패드 버튼음',
          },
          {
            id: 'tpl-mys-p8',
            name: '복도로 돌아가기',
            type: 'move',
            x: 15,
            y: 85,
            description: '씬 2로 돌아갑니다.',
            targetSceneId: 'tpl-mys-s2',
            soundUrl: '/audio/sfx/sfx-footsteps.mp3',
            soundTitle: '👣 발소리 (방 이동)',
          },
        ],
      },
    ],
  },
  {
    id: 'story-multi-ending',
    badge: '3씬 · 스토리·선택지',
    name: '📖 선택지 추리 & 멀티 엔딩 뼈대',
    summary: '자물쇠 없이 대사 넘기기 + 선택지 분기 + 해피/배드엔딩으로 구성된 스토리 게임',
    title: '심야의 수상한 초대장 (스토리 초안)',
    genre: '추리·미스터리',
    difficulty: '쉬움',
    description: '당신의 선택에 따라 결말이 달라지는 인터랙티브 스토리 게임입니다.',
    scenes: [
      {
        id: 'tpl-st-s1',
        title: '도입부 (선택의 기로)',
        sceneType: 'story',
        backgroundUrl: '',
        bgmUrl: '/audio/bgm/bgm-mystery.mp3',
        bgmTitle: '🔍 추리·미스터리 (기본 BGM)',
        pins: [],
        dialogues: [
          {
            id: 'tpl-st-d1',
            speaker: '내레이션',
            text: '자정이 넘은 시각, 현관문 틈으로 붉은 봉투 하나가 밀려 들어왔다.',
            soundUrl: '/audio/sfx/sfx-paper.mp3',
            soundTitle: '📄 종이/쪽지 펼치는 소리',
          },
          {
            id: 'tpl-st-d2',
            speaker: '의문의 목소리',
            text: '"기다리고 있었어. 지금 당장 문을 열고 나올래, 아니면 편지부터 읽어볼래?"',
          },
        ],
        storyEndType: 'choices',
        choices: [
          {
            id: 'tpl-st-c1',
            label: '✉️ 침착하게 편지부터 읽어본다',
            targetSceneId: 'tpl-st-s2',
          },
          {
            id: 'tpl-st-c2',
            label: '🚪 바로 현관문을 열어 확인한다',
            targetSceneId: 'tpl-st-s3',
          },
        ],
      },
      {
        id: 'tpl-st-s2',
        title: '엔딩 A (해피엔딩)',
        sceneType: 'story',
        backgroundUrl: '',
        bgmUrl: '/audio/bgm/bgm-fantasy.mp3',
        bgmTitle: '✨ 판타지·SF (기본 BGM)',
        pins: [],
        dialogues: [
          {
            id: 'tpl-st-d3',
            speaker: '내레이션',
            text: '편지 안에는 친구가 몰래 준비한 깜짝 파티 초대장과 보물 지도가 들어 있었다!',
            soundUrl: '/audio/sfx/sfx-clue.mp3',
            soundTitle: '✨ 단서 발견 소리',
          },
        ],
        storyEndType: 'ending',
        endingEmoji: '🌸',
        endingTitle: '해피엔딩 #1 — 숨겨진 초대장',
        endingMessage: '침착한 선택 덕분에 숨겨진 진실을 발견했습니다! 다른 선택지도 골라보세요.',
      },
      {
        id: 'tpl-st-s3',
        title: '엔딩 B (배드엔딩)',
        sceneType: 'story',
        backgroundUrl: '',
        bgmUrl: '/audio/bgm/bgm-horror.mp3',
        bgmTitle: '👻 공포·스릴러 (기본 BGM)',
        pins: [],
        dialogues: [
          {
            id: 'tpl-st-d4',
            speaker: '내레이션',
            text: '문을 열자마자 어두운 복도에서 차가운 바람과 함께 문이 쾅 닫혀버렸다…!',
            soundUrl: '/audio/sfx/sfx-scare.mp3',
            soundTitle: '😱 깜짝 공포 연출음',
          },
        ],
        storyEndType: 'ending',
        endingEmoji: '💀',
        endingTitle: '배드엔딩 #1 — 너무 성급한 선택',
        endingMessage: '조금 더 신중했어야 했을지도 모릅니다. 다시 플레이해서 다른 선택지를 골라보세요!',
      },
    ],
  },
];

// ============================================================================
// Web Audio API Synthesizer for Built-in Preview / Preset Audio Support
// ============================================================================
const playSynthesizedPreset = (presetUrl: string) => {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  const now = ctx.currentTime;

  if (presetUrl === 'synth:sfx-clue') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  } else if (presetUrl === 'synth:sfx-lock') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.setValueAtTime(640, now + 0.08);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  } else if (presetUrl === 'synth:sfx-move') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.3);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  } else if (presetUrl === 'synth:bgm-ambient') {
    [220, 261.63, 329.63].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.4);
    });
  }
};

// ============================================================================
// Initial Clean Blank State (No Pre-Populated Examples on Initial Screen)
// ============================================================================
const INITIAL_SCENES: Scene[] = [
  {
    id: 'scene-1',
    title: '씬 1',
    backgroundUrl: '',
    bgmUrl: '',
    bgmTitle: '',
    pins: [],
  },
];

// ============================================================================
// Main Escape Room Editor Page Component
// ============================================================================
export default function EscapeRoomEditorPage() {
  // 1. Project Header State
  const [roomTitle, setRoomTitle] = useState<string>('제목 없는 방탈출');
  const [lastSavedAt, setLastSavedAt] = useState<string>('저장 전');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // 2. Scenes & Undo/Redo History State
  const [scenes, setScenes] = useState<Scene[]>(INITIAL_SCENES);
  const [historyPast, setHistoryPast] = useState<Scene[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<Scene[][]>([]);
  const dragSnapshotRef = useRef<Scene[] | null>(null);

  const [activeSceneId, setActiveSceneId] = useState<string>(
    INITIAL_SCENES[0].id
  );
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [selectedDialogueIndex, setSelectedDialogueIndex] = useState<number>(0);

  // 3. Resizable Panel Dimensions State (Left, Right, Bottom)
  const [leftPanelWidth, setLeftPanelWidth] = useState<number>(240);
  const [rightPanelWidth, setRightPanelWidth] = useState<number>(360);
  const [bottomPanelHeight, setBottomPanelHeight] = useState<number>(176);
  const [resizingPanel, setResizingPanel] = useState<ResizingPanelType>(null);

  const resizeStartRef = useRef<{
    mouseX: number;
    mouseY: number;
    initialSize: number;
  }>({ mouseX: 0, mouseY: 0, initialSize: 0 });

  // 4. Context Menu for Left Panel (PowerPoint style right-click)
  const [contextMenu, setContextMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
    targetSceneId?: string;
  }>({ visible: false, x: 0, y: 0 });

  // 5. Media Library (Bottom Panel) State — Background, Clue, Audio (BGM & SFX)
  const [mediaTab, setMediaTab] = useState<'background' | 'clue' | 'audio'>(
    'background'
  );
  const [audioUploadSubType, setAudioUploadSubType] = useState<'bgm' | 'sfx'>(
    'sfx'
  );
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([
    {
      id: 'preset-bg-study',
      title: '고풍스러운 서재',
      category: 'background',
      tag: '기본 프리셋 · 추리',
      url: '/presets/bg-study.png',
    },
    {
      id: 'preset-bg-classroom',
      title: '노을 진 방과후 교실',
      category: 'background',
      tag: '기본 프리셋 · 학원',
      url: '/presets/bg-classroom.png',
    },
    {
      id: 'preset-bg-cafe',
      title: '따뜻한 감성 카페',
      category: 'background',
      tag: '기본 프리셋 · 일상',
      url: '/presets/bg-cafe.png',
    },
    {
      id: 'preset-bg-basement',
      title: '어두운 지하 밀실',
      category: 'background',
      tag: '기본 프리셋 · 공포',
      url: '/presets/bg-basement.png',
    },
    {
      id: 'preset-bg-office',
      title: '야근하는 밤 사무실',
      category: 'background',
      tag: '기본 프리셋 · 일상',
      url: '/presets/bg-office.png',
    },
    {
      id: 'preset-bg-convenience',
      title: '비 오는 심야 편의점',
      category: 'background',
      tag: '기본 프리셋 · 스릴러',
      url: '/presets/bg-convenience.png',
    },
    {
      id: 'preset-bg-room',
      title: '아늑한 원룸 자취방',
      category: 'background',
      tag: '기본 프리셋 · 추리',
      url: '/presets/bg-room.png',
    },
    {
      id: 'preset-bg-hospital',
      title: '불 꺼진 폐병원 복도',
      category: 'background',
      tag: '기본 프리셋 · 공포',
      url: '/presets/bg-hospital.png',
    },
    {
      id: 'preset-bg-fantasy-tower',
      title: '신비로운 마법사의 탑',
      category: 'background',
      tag: '기본 프리셋 · 판타지',
      url: '/presets/bg-fantasy-tower.png',
    },
    {
      id: 'preset-bg-spaceship',
      title: '우주선 조종실',
      category: 'background',
      tag: '기본 프리셋 · SF',
      url: '/presets/bg-spaceship.png',
    },
    {
      id: 'preset-bg-cabin',
      title: '눈 내리는 숲속 산장',
      category: 'background',
      tag: '기본 프리셋 · 미스터리',
      url: '/presets/bg-cabin.png',
    },
    {
      id: 'preset-bg-subway',
      title: '막차 끊긴 새벽 지하철',
      category: 'background',
      tag: '기본 프리셋 · 괴담',
      url: '/presets/bg-subway.png',
    },
    {
      id: 'preset-clue-note',
      title: '낡은 백지 쪽지',
      category: 'clue',
      tag: '기본 단서 · 공용',
      url: '/presets/clue-note.png',
    },
    {
      id: 'preset-clue-letter',
      title: '봉인된 비밀 편지',
      category: 'clue',
      tag: '기본 단서 · 공용',
      url: '/presets/clue-letter.png',
    },
    {
      id: 'preset-clue-key',
      title: '오래된 황동 열쇠',
      category: 'clue',
      tag: '기본 단서 · 공용',
      url: '/presets/clue-key.png',
    },
    {
      id: 'preset-clue-diary',
      title: '잠긴 가죽 수첩',
      category: 'clue',
      tag: '기본 단서 · 공용',
      url: '/presets/clue-diary.png',
    },
  ]);
  const [showCluePickerHighlight, setShowCluePickerHighlight] =
    useState<boolean>(false);

  // Hidden File Input Refs (No URL inputs anywhere)
  const libraryImageInputRef = useRef<HTMLInputElement | null>(null);
  const libraryAudioInputRef = useRef<HTMLInputElement | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);
  const clueFileInputRef = useRef<HTMLInputElement | null>(null);
  const pinSfxFileInputRef = useRef<HTMLInputElement | null>(null);
  const sceneBgmFileInputRef = useRef<HTMLInputElement | null>(null);
  const storyOverlayFileInputRef = useRef<HTMLInputElement | null>(null);

  // Audio Playback Refs (Preview & Test Play BGM/SFX)
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const playBgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const playBgmUrlRef = useRef<string>('');
  const [isPreviewingBgm, setIsPreviewingBgm] = useState<boolean>(false);

  // 6. Canvas Pan & Zoom + Pin Dragging State
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [draggingPinId, setDraggingPinId] = useState<string | null>(null);
  const canvasViewportRef = useRef<HTMLDivElement | null>(null);
  const imageContainerRef = useRef<HTMLDivElement | null>(null);

  // 7. Modals: Test Play & Deploy
  const [isTestPlayOpen, setIsTestPlayOpen] = useState<boolean>(false);
  const [playSceneId, setPlaySceneId] = useState<string>(INITIAL_SCENES[0].id);
  const [playActivePin, setPlayActivePin] = useState<Pin | null>(null);
  const [playPasswordInput, setPlayPasswordInput] = useState<string>('');
  const [playFeedback, setPlayFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [unlockedPinIds, setUnlockedPinIds] = useState<string[]>([]);
  const [playStartTime, setPlayStartTime] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [isEscaped, setIsEscaped] = useState<boolean>(false);
  const [clearSeconds, setClearSeconds] = useState<number>(0);
  const [isPlaySceneHintOpen, setIsPlaySceneHintOpen] = useState<boolean>(false);
  const [isPlayLockHintOpen, setIsPlayLockHintOpen] = useState<boolean>(false);
  const [hintUsedCount, setHintUsedCount] = useState<number>(0);
  const [revealedHintKeys, setRevealedHintKeys] = useState<string[]>([]);
  const [playDialogueIndex, setPlayDialogueIndex] = useState<number>(0);
  const [playEndingInfo, setPlayEndingInfo] = useState<{
    emoji: string;
    title: string;
    message: string;
    isStoryEnding?: boolean;
    imageUrl?: string;
    couponCode?: string;
    ctaLabel?: string;
    ctaUrl?: string;
  } | null>(null);
  const [copiedEndingCoupon, setCopiedEndingCoupon] = useState<boolean>(false);

  const [editingGameId, setEditingGameId] = useState<string | null>(null);
  const [editingGameStatus, setEditingGameStatus] = useState<'draft' | 'published'>('draft');
  const [isSavingDraft, setIsSavingDraft] = useState<boolean>(false);
  const [roomDescription, setRoomDescription] = useState<string>('');
  const [roomGenre, setRoomGenre] = useState<string>('추리·미스터리');
  const [roomDifficulty, setRoomDifficulty] = useState<'쉬움' | '보통' | '어려움'>('보통');
  const [isPublicGame, setIsPublicGame] = useState<boolean>(true);
  const [agreedToPolicy, setAgreedToPolicy] = useState<boolean>(false);
  const [isLoadingEdit, setIsLoadingEdit] = useState<boolean>(false);
  const [autosaveDraft, setAutosaveDraft] = useState<AutosaveDraft | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const autosaveReadyRef = useRef<boolean>(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState<boolean>(false);
  const [isPublishFormOpen, setIsPublishFormOpen] = useState<boolean>(false);
  const [dismissedMobileNotice, setDismissedMobileNotice] = useState<boolean>(false);
  const [isDeployModalOpen, setIsDeployModalOpen] = useState<boolean>(false);
  const [isDeploying, setIsDeploying] = useState<boolean>(false);
  const [deployedUrl, setDeployedUrl] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    email?: string;
    nickname?: string;
  } | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authNickname, setAuthNickname] = useState<string>('');
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Derived active scene & selected pin
  const activeScene =
    scenes.find((s) => s.id === activeSceneId) || scenes[0];
  const selectedPin =
    activeScene?.pins.find((p) => p.id === selectedPinId) || null;

  // Helper: Show non-blocking toast notification
  const triggerToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setCurrentUser({
          id: data.user.id,
          email: data.user.email,
          nickname: data.user.user_metadata?.nickname,
        });
      }
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setCurrentUser({
          id: session.user.id,
          email: session.user.email,
          nickname: session.user.user_metadata?.nickname,
        });
      } else {
        setCurrentUser(null);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  // Load existing game when opened in Edit Mode (/editor?edit=<gameId>)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const editId = new URLSearchParams(window.location.search).get('edit');
    if (!editId) return;

    let cancelled = false;
    const loadExistingGame = async () => {
      setIsLoadingEdit(true);
      const { data, error } = await supabase
        .from('games')
        .select('id, title, description, genre, difficulty, status, is_public, scenes, user_id')
        .eq('id', editId)
        .single();

      if (cancelled) return;
      setIsLoadingEdit(false);

      if (error || !data) {
        triggerToast('수정할 게임을 불러오지 못했습니다.');
        return;
      }

      const loadedScenes = Array.isArray(data.scenes) && data.scenes.length > 0
        ? (data.scenes as Scene[])
        : INITIAL_SCENES;

      setEditingGameId(data.id);
      setEditingGameStatus(data.status === 'draft' ? 'draft' : 'published');
      setRoomTitle(data.title || '제목 없는 방탈출');
      setRoomDescription(data.description || '');
      if (data.genre) setRoomGenre(data.genre);
      if (data.difficulty === '쉬움' || data.difficulty === '보통' || data.difficulty === '어려움') {
        setRoomDifficulty(data.difficulty);
      }
      if (typeof data.is_public === 'boolean') {
        setIsPublicGame(data.is_public);
      }
      setScenes(loadedScenes);
      setActiveSceneId(loadedScenes[0].id);
      setSelectedPinId(null);
      setHistoryPast([]);
      setHistoryFuture([]);
      triggerToast('기존 방탈출을 수정 모드로 불러왔습니다.');
    };

    loadExistingGame();
    return () => {
      cancelled = true;
    };
  }, [triggerToast]);

  // Helper: LocalStorage autosave key (separated for New vs Edit mode)
  const getAutosaveKey = useCallback((gameId: string | null) => {
    return gameId ? `enteroom_autosave_edit_${gameId}` : 'enteroom_autosave_new';
  }, []);

  // Check for existing local autosave once initial load is settled
  useEffect(() => {
    if (typeof window === 'undefined' || isLoadingEdit) return;
    const urlEditId = new URLSearchParams(window.location.search).get('edit');
    if (urlEditId && !editingGameId) return;

    const key = getAutosaveKey(editingGameId);
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as AutosaveDraft;
        if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
          setAutosaveDraft(parsed);
        }
      }
    } catch {
      // Ignore corrupt localStorage data
    } finally {
      autosaveReadyRef.current = true;
    }
  }, [editingGameId, isLoadingEdit, getAutosaveKey]);

  // Debounced auto-save to localStorage (1.5s after any change)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!autosaveReadyRef.current || isLoadingEdit || autosaveDraft) return;

    setHasUnsavedChanges(true);
    const key = getAutosaveKey(editingGameId);
    const timer = setTimeout(() => {
      const payload: AutosaveDraft = {
        savedAt: new Date().toISOString(),
        roomTitle,
        roomDescription,
        roomGenre,
        roomDifficulty,
        isPublicGame,
        scenes,
      };
      try {
        window.localStorage.setItem(key, JSON.stringify(payload));
        const nowStr = new Date().toLocaleTimeString('ko-KR', {
          hour: '2-digit',
          minute: '2-digit',
        });
        setLastSavedAt(`자동저장 ${nowStr}`);
      } catch {
        setLastSavedAt('로컬 용량 초과(임시저장 권장)');
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [
    roomTitle,
    roomDescription,
    roomGenre,
    roomDifficulty,
    isPublicGame,
    scenes,
    editingGameId,
    isLoadingEdit,
    autosaveDraft,
    getAutosaveKey,
  ]);

  // Warn before accidentally closing/refreshing tab with unsaved changes
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleRestoreAutosave = () => {
    if (!autosaveDraft) return;
    setRoomTitle(autosaveDraft.roomTitle || '제목 없는 방탈출');
    setRoomDescription(autosaveDraft.roomDescription || '');
    if (autosaveDraft.roomGenre) setRoomGenre(autosaveDraft.roomGenre);
    if (autosaveDraft.roomDifficulty) setRoomDifficulty(autosaveDraft.roomDifficulty);
    if (typeof autosaveDraft.isPublicGame === 'boolean') {
      setIsPublicGame(autosaveDraft.isPublicGame);
    }
    setScenes(autosaveDraft.scenes);
    setActiveSceneId(autosaveDraft.scenes[0].id);
    setSelectedPinId(null);
    setAutosaveDraft(null);
    setHasUnsavedChanges(true);
    triggerToast('💾 자동저장된 작업을 복구했습니다.');
  };

  const handleDiscardAutosave = () => {
    try {
      window.localStorage.removeItem(getAutosaveKey(editingGameId));
    } catch {
      // Ignore storage error
    }
    setAutosaveDraft(null);
    triggerToast('이전 자동저장 기록을 정리했습니다.');
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (authMode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
          options: {
            data: {
              nickname:
                authNickname.trim() || authEmail.trim().split('@')[0] || '제작자',
            },
          },
        });
        if (error) throw error;
        triggerToast('회원가입 및 로그인되었습니다! 이제 [🚀 배포하기]를 눌러주세요.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: authEmail.trim(),
          password: authPassword,
        });
        if (error) throw error;
        triggerToast('로그인되었습니다! 이제 [🚀 배포하기]를 눌러주세요.');
      }
      setIsAuthModalOpen(false);
      setAuthPassword('');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : '인증 처리 중 오류가 발생했습니다.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // ============================================================================
  // History-Aware Scene Updater + Undo (Ctrl+Z) & Redo (Ctrl+Shift+Z)
  // ============================================================================
  const cloneScenes = (list: Scene[]): Scene[] =>
    list.map((s) => ({
      ...s,
      pins: s.pins.map((p) => ({ ...p })),
      dialogues: s.dialogues ? s.dialogues.map((d) => ({ ...d })) : undefined,
      choices: s.choices ? s.choices.map((c) => ({ ...c })) : undefined,
    }));

  const commitScenesChange = useCallback(
    (updater: Scene[] | ((prev: Scene[]) => Scene[])) => {
      setScenes((prev) => {
        const next =
          typeof updater === 'function' ? updater(prev) : updater;
        setHistoryPast((past) => [...past.slice(-39), cloneScenes(prev)]);
        setHistoryFuture([]);
        return next;
      });
    },
    []
  );

  const canUndo = historyPast.length > 0;
  const canRedo = historyFuture.length > 0;

  const handleUndo = useCallback(() => {
    if (historyPast.length === 0) return;
    const previousState = historyPast[historyPast.length - 1];
    setHistoryPast((prev) => prev.slice(0, -1));
    setHistoryFuture((future) => [cloneScenes(scenes), ...future]);
    setScenes(previousState);

    if (!previousState.some((s) => s.id === activeSceneId)) {
      setActiveSceneId(previousState[0]?.id || '');
    }
    triggerToast('↶ 실행 취소되었습니다.');
  }, [historyPast, scenes, activeSceneId, triggerToast]);

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0) return;
    const nextState = historyFuture[0];
    setHistoryFuture((future) => future.slice(1));
    setHistoryPast((past) => [...past, cloneScenes(scenes)]);
    setScenes(nextState);

    if (!nextState.some((s) => s.id === activeSceneId)) {
      setActiveSceneId(nextState[0]?.id || '');
    }
    triggerToast('↷ 다시 실행되었습니다.');
  }, [historyFuture, scenes, activeSceneId, triggerToast]);

  // ============================================================================
  // Audio Playback Helper (Supports Uploaded Data URLs & Synth Presets)
  // ============================================================================
  const playAudioSource = useCallback((url?: string, loop = false) => {
    if (!url) return;
    if (url.startsWith('synth:')) {
      playSynthesizedPreset(url);
      return;
    }
    try {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current.currentTime = 0;
      }
      const audio = new Audio(url);
      audio.loop = loop;
      previewAudioRef.current = audio;
      audio.onended = () => setIsPreviewingBgm(false);
      audio.play().catch(() => {});
    } catch {
      // Ignore playback error in restricted environments
    }
  }, []);

  const stopPreviewAudio = useCallback(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
      previewAudioRef.current = null;
    }
    setIsPreviewingBgm(false);
  }, []);

  // Manage BGM during Test Play Modal (Seamless across scenes with identical BGM URL)
  useEffect(() => {
    if (!isTestPlayOpen) {
      if (playBgmAudioRef.current) {
        playBgmAudioRef.current.pause();
        playBgmAudioRef.current = null;
      }
      playBgmUrlRef.current = '';
      return;
    }

    const playScene =
      scenes.find((s) => s.id === playSceneId) || scenes[0];
    const nextUrl = playScene?.bgmUrl || '';

    if (nextUrl === playBgmUrlRef.current) {
      return;
    }

    if (playBgmAudioRef.current) {
      playBgmAudioRef.current.pause();
      playBgmAudioRef.current = null;
    }
    playBgmUrlRef.current = nextUrl;

    if (nextUrl) {
      if (nextUrl.startsWith('synth:')) {
        playSynthesizedPreset(nextUrl);
      } else {
        try {
          const bgm = new Audio(nextUrl);
          bgm.loop = true;
          bgm.volume = 0.5;
          playBgmAudioRef.current = bgm;
          bgm.play().catch(() => {});
        } catch {
          // Ignore blocked autoplay
        }
      }
    }
  }, [isTestPlayOpen, playSceneId, scenes]);

  useEffect(() => {
    return () => {
      if (playBgmAudioRef.current) {
        playBgmAudioRef.current.pause();
        playBgmAudioRef.current = null;
      }
      playBgmUrlRef.current = '';
    };
  }, []);

  // ============================================================================
  // Delete Selected Pin Handler (Button & Delete Key)
  // ============================================================================
  const handleDeleteSelectedPin = useCallback(() => {
    if (!selectedPin) return;
    const deletedName = selectedPin.name;
    const targetPinId = selectedPin.id;
    commitScenesChange((prev) =>
      prev.map((s) => {
        if (s.id !== activeScene.id) return s;
        return {
          ...s,
          pins: s.pins.filter((p) => p.id !== targetPinId),
        };
      })
    );
    setSelectedPinId(null);
    triggerToast(`'${deletedName}' 핀이 삭제되었습니다.`);
  }, [selectedPin, activeScene.id, commitScenesChange, triggerToast]);

  // ============================================================================
  // Global Keyboard Shortcuts: Ctrl+Z (Undo), Ctrl+Shift+Z (Redo), Delete (Pin)
  // ============================================================================
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isTyping =
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' ||
          (activeEl as HTMLElement).isContentEditable);

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        if (!isTyping) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }

      if (
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z') ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y')
      ) {
        if (!isTyping) {
          e.preventDefault();
          handleRedo();
        }
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && !isTyping) {
        if (selectedPinId && !isTestPlayOpen && !isDeployModalOpen) {
          e.preventDefault();
          handleDeleteSelectedPin();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    handleUndo,
    handleRedo,
    handleDeleteSelectedPin,
    selectedPinId,
    isTestPlayOpen,
    isDeployModalOpen,
  ]);

  // Close context menu on window click
  useEffect(() => {
    const handleGlobalClick = () => {
      if (contextMenu.visible) {
        setContextMenu({ visible: false, x: 0, y: 0 });
      }
    };
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [contextMenu.visible]);

  // ============================================================================
  // Panel Resize Drag Listeners (Left, Right, Bottom Panels)
  // ============================================================================
  const handleStartResize = (
    panel: ResizingPanelType,
    e: React.MouseEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const initialSize =
      panel === 'left'
        ? leftPanelWidth
        : panel === 'right'
        ? rightPanelWidth
        : bottomPanelHeight;

    resizeStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      initialSize,
    };
    setResizingPanel(panel);
  };

  useEffect(() => {
    if (!resizingPanel) return;

    const handleWindowMouseMove = (e: MouseEvent) => {
      const { mouseX, mouseY, initialSize } = resizeStartRef.current;

      if (resizingPanel === 'left') {
        const deltaX = e.clientX - mouseX;
        const nextWidth = Math.min(480, Math.max(160, initialSize + deltaX));
        setLeftPanelWidth(nextWidth);
      } else if (resizingPanel === 'right') {
        const deltaX = mouseX - e.clientX;
        const nextWidth = Math.min(560, Math.max(260, initialSize + deltaX));
        setRightPanelWidth(nextWidth);
      } else if (resizingPanel === 'bottom') {
        const deltaY = mouseY - e.clientY;
        const nextHeight = Math.min(440, Math.max(110, initialSize + deltaY));
        setBottomPanelHeight(nextHeight);
      }
    };

    const handleWindowMouseUp = () => {
      setResizingPanel(null);
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [resizingPanel]);

  // ============================================================================
  // Scene Management Handlers (Left Panel)
  // ============================================================================
  const handleAddScene = (sceneType: SceneType = 'explore') => {
    const nextNum = scenes.length + 1;
    const newScene: Scene =
      sceneType === 'story'
        ? {
            id: `scene-${Date.now()}`,
            title: `스토리 ${nextNum}`,
            sceneType: 'story',
            backgroundUrl: '',
            bgmUrl: '',
            bgmTitle: '',
            pins: [],
            dialogues: [
              {
                id: `dlg-${Date.now()}`,
                speaker: '',
                text: '여기에 첫 번째 스토리 대사를 입력하세요.',
              },
            ],
            storyEndType: 'next',
            nextSceneId: '',
            nextButtonLabel: '다음으로 ▶',
            choices: [],
          }
        : {
            id: `scene-${Date.now()}`,
            title: `씬 ${nextNum}`,
            sceneType: 'explore',
            backgroundUrl: '',
            bgmUrl: '',
            bgmTitle: '',
            pins: [],
          };
    commitScenesChange((prev) => [...prev, newScene]);
    setActiveSceneId(newScene.id);
    setSelectedPinId(null);
    setSelectedDialogueIndex(0);
    triggerToast(
      sceneType === 'story'
        ? `📖 '${newScene.title}' 스토리 씬이 추가되었습니다.`
        : `🔍 '${newScene.title}' 탐색 씬이 추가되었습니다.`
    );
  };

  const handleUpdateStoryScene = (patch: Partial<Scene>) => {
    commitScenesChange((prev) =>
      prev.map((s) => (s.id === activeScene.id ? { ...s, ...patch } : s))
    );
  };

  const handleSwitchSceneType = (nextType: SceneType) => {
    if ((activeScene.sceneType || 'explore') === nextType) return;
    commitScenesChange((prev) =>
      prev.map((s) => {
        if (s.id !== activeScene.id) return s;
        if (nextType === 'story') {
          return {
            ...s,
            sceneType: 'story',
            dialogues:
              s.dialogues && s.dialogues.length > 0
                ? s.dialogues
                : [
                    {
                      id: `dlg-${Date.now()}`,
                      speaker: '',
                      text: '여기에 스토리 대사를 입력하세요.',
                    },
                  ],
            storyEndType: s.storyEndType || 'next',
            nextButtonLabel: s.nextButtonLabel || '다음으로 ▶',
            choices: s.choices || [],
          };
        }
        return { ...s, sceneType: 'explore' };
      })
    );
    setSelectedPinId(null);
    setSelectedDialogueIndex(0);
    triggerToast(
      nextType === 'story'
        ? '📖 스토리 씬으로 전환되었습니다.'
        : '🔍 탐색 씬으로 전환되었습니다.'
    );
  };

  const handleAddDialogue = () => {
    const existing = activeScene.dialogues || [];
    const lastSpeaker = existing[existing.length - 1]?.speaker || '';
    const newDlg: StoryDialogue = {
      id: `dlg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      speaker: lastSpeaker,
      text: '',
    };
    const nextList = [...existing, newDlg];
    handleUpdateStoryScene({ dialogues: nextList });
    setSelectedDialogueIndex(nextList.length - 1);
  };

  const handleUpdateDialogue = (idx: number, patch: Partial<StoryDialogue>) => {
    const existing = activeScene.dialogues || [];
    const nextList = existing.map((d, i) =>
      i === idx ? { ...d, ...patch } : d
    );
    handleUpdateStoryScene({ dialogues: nextList });
  };

  const handleDeleteDialogue = (idx: number) => {
    const existing = activeScene.dialogues || [];
    if (existing.length <= 1) {
      triggerToast('스토리 씬에는 최소 1개의 대사가 필요합니다.');
      return;
    }
    const nextList = existing.filter((_, i) => i !== idx);
    handleUpdateStoryScene({ dialogues: nextList });
    setSelectedDialogueIndex((prev) => Math.max(0, Math.min(prev, nextList.length - 1)));
  };

  const handleAddChoice = () => {
    const existing = activeScene.choices || [];
    if (existing.length >= 4) {
      triggerToast('선택지는 한 씬당 최대 4개까지 추가할 수 있습니다.');
      return;
    }
    const fallbackTarget = scenes.find((s) => s.id !== activeScene.id)?.id || '';
    const newChoice: StoryChoice = {
      id: `choice-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: `선택지 ${existing.length + 1}`,
      targetSceneId: fallbackTarget,
    };
    handleUpdateStoryScene({ choices: [...existing, newChoice] });
  };

  const handleUpdateChoice = (choiceId: string, patch: Partial<StoryChoice>) => {
    const existing = activeScene.choices || [];
    handleUpdateStoryScene({
      choices: existing.map((c) => (c.id === choiceId ? { ...c, ...patch } : c)),
    });
  };

  const handleDeleteChoice = (choiceId: string) => {
    const existing = activeScene.choices || [];
    handleUpdateStoryScene({
      choices: existing.filter((c) => c.id !== choiceId),
    });
  };

  const handleDuplicateScene = (sceneId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const target = scenes.find((s) => s.id === sceneId);
    if (!target) return;

    const clonedPins: Pin[] = target.pins.map((pin, idx) => ({
      ...pin,
      id: `pin-${Date.now()}-${idx}`,
    }));

    const duplicated: Scene = {
      ...target,
      id: `scene-${Date.now()}`,
      title: `${target.title} (복제본)`,
      pins: clonedPins,
      dialogues: target.dialogues
        ? target.dialogues.map((d, idx) => ({ ...d, id: `dlg-${Date.now()}-${idx}` }))
        : undefined,
      choices: target.choices
        ? target.choices.map((c, idx) => ({ ...c, id: `choice-${Date.now()}-${idx}` }))
        : undefined,
    };

    const index = scenes.findIndex((s) => s.id === sceneId);
    const updated = [...scenes];
    updated.splice(index + 1, 0, duplicated);

    commitScenesChange(updated);
    setActiveSceneId(duplicated.id);
    setSelectedPinId(duplicated.pins[0]?.id || null);
    triggerToast(`'${target.title}' 씬이 복제되었습니다.`);
  };

  const handleDeleteScene = (sceneId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (scenes.length <= 1) {
      triggerToast('최소 1개의 씬은 유지되어야 합니다.');
      return;
    }
    const target = scenes.find((s) => s.id === sceneId);
    const remaining = scenes.filter((s) => s.id !== sceneId);
    commitScenesChange(remaining);
    if (activeSceneId === sceneId) {
      setActiveSceneId(remaining[0].id);
      setSelectedPinId(remaining[0].pins[0]?.id || null);
    }
    triggerToast(`'${target?.title || '씬'}'이(가) 삭제되었습니다.`);
  };

  const handleUpdateSceneTitle = (sceneId: string, newTitle: string) => {
    commitScenesChange((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, title: newTitle } : s))
    );
  };

  const handleUpdateSceneHint = (sceneId: string, newHint: string) => {
    commitScenesChange((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, hint: newHint } : s))
    );
  };

  const handleApplyTemplate = (tpl: (typeof STARTER_TEMPLATES)[number]) => {
    const cloned = cloneScenes(tpl.scenes);
    commitScenesChange(cloned);
    setRoomTitle(tpl.title);
    setRoomGenre(tpl.genre);
    setRoomDifficulty(tpl.difficulty);
    setRoomDescription(tpl.description);
    setActiveSceneId(cloned[0].id);
    setSelectedPinId(cloned[0].pins[0]?.id || null);
    setSelectedDialogueIndex(0);
    setIsTemplateModalOpen(false);
    triggerToast(`'${tpl.name}' 뼈대를 불러왔습니다! 배경 사진과 내용만 내 것으로 바꿔보세요.`);
  };

  const handleUpdateSceneBgm = (bgmUrl: string, bgmTitle: string) => {
    commitScenesChange((prev) =>
      prev.map((s) =>
        s.id === activeScene.id ? { ...s, bgmUrl, bgmTitle } : s
      )
    );
    if (bgmUrl) {
      triggerToast(
        `'${activeScene.title}'의 BGM으로 '${bgmTitle}'이(가) 설정되었습니다.`
      );
    } else {
      stopPreviewAudio();
      triggerToast(`'${activeScene.title}'의 BGM이 해제되었습니다.`);
    }
  };

  // ============================================================================
  // File Upload & Media Asset Registration Handlers (Images & Audio)
  // ============================================================================
  const compressImageDataUrlToWebP = (
    originalDataUrl: string,
    maxDimension = 1600,
    quality = 0.82
  ): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            const ratio = Math.min(maxDimension / width, maxDimension / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(originalDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const webpUrl = canvas.toDataURL('image/webp', quality);
          if (
            webpUrl.startsWith('data:image/webp') &&
            webpUrl.length < originalDataUrl.length
          ) {
            resolve(webpUrl);
          } else {
            resolve(originalDataUrl);
          }
        } catch {
          resolve(originalDataUrl);
        }
      };
      img.onerror = () => resolve(originalDataUrl);
      img.src = originalDataUrl;
    });
  };

  const readFilesAsDataUrls = (
    files: FileList | null,
    onLoaded: (results: { name: string; dataUrl: string }[]) => void
  ) => {
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);
    const loaded: { name: string; dataUrl: string }[] = [];

    fileArray.forEach((file) => {
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          let finalDataUrl = reader.result;
          if (file.type.startsWith('image/') && file.type !== 'image/gif') {
            finalDataUrl = await compressImageDataUrlToWebP(finalDataUrl);
          }
          loaded.push({
            name: file.name.replace(/\.[^/.]+$/, ''),
            dataUrl: finalDataUrl,
          });
          if (loaded.length === fileArray.length) {
            onLoaded(loaded);
          }
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleUploadImagesToLibrary = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const targetCategory = mediaTab === 'clue' ? 'clue' : 'background';
    readFilesAsDataUrls(e.target.files, (results) => {
      const created: MediaAsset[] = results.map((item, idx) => ({
        id: `asset-img-${Date.now()}-${idx}`,
        title:
          item.name ||
          `${targetCategory === 'background' ? '배경' : '단서'} 이미지`,
        category: targetCategory,
        tag: targetCategory === 'background' ? '배경 에셋' : '단서 에셋',
        url: item.dataUrl,
      }));
      setMediaAssets((prev) => [...prev, ...created]);
      triggerToast(
        `${created.length}개의 이미지가 [${
          targetCategory === 'background' ? '배경 이미지' : '단서 이미지'
        }] 탭에 추가되었습니다.`
      );
    });
    e.target.value = '';
  };

  const handleUploadAudioToLibrary = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    readFilesAsDataUrls(e.target.files, (results) => {
      const created: MediaAsset[] = results.map((item, idx) => ({
        id: `asset-aud-${Date.now()}-${idx}`,
        title:
          item.name ||
          (audioUploadSubType === 'bgm' ? '배경음악' : '효과음'),
        category: 'audio',
        audioSubType: audioUploadSubType,
        tag: audioUploadSubType === 'bgm' ? 'BGM' : '효과음(SFX)',
        url: item.dataUrl,
      }));
      setMediaAssets((prev) => [...prev, ...created]);
      triggerToast(
        `${created.length}개의 ${
          audioUploadSubType === 'bgm' ? '배경음악(BGM)' : '효과음(SFX)'
        }이 음악 라이브러리에 추가되었습니다.`
      );
    });
    e.target.value = '';
  };

  const handleDeleteMediaAsset = (
    assetId: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    setMediaAssets((prev) => prev.filter((a) => a.id !== assetId));
    triggerToast('미디어 에셋이 삭제되었습니다.');
  };

  // ============================================================================
  // Pin Management Handlers (Inspector & Canvas)
  // ============================================================================
  const handleAddPin = (type: PinType) => {
    const fallbackTargetScene =
      scenes.find((s) => s.id !== activeScene.id)?.id || activeScene.id;

    const offset = (activeScene.pins.length % 5) * 4 - 8;

    const newPin: Pin = {
      id: `pin-${Date.now()}`,
      name:
        type === 'clue'
          ? '새 단서'
          : type === 'lock'
          ? '새 자물쇠'
          : '새 이동 통로',
      type,
      x: Math.min(85, Math.max(15, 50 + offset)),
      y: Math.min(85, Math.max(15, 50 + offset)),
      description: '',
      popupImageUrl: type === 'clue' ? '' : undefined,
      quizQuestion: type === 'lock' ? '' : undefined,
      quizAnswer: type === 'lock' ? '' : undefined,
      unlockMessage: type === 'lock' ? '' : undefined,
      isEnding: type === 'lock' ? false : undefined,
      targetSceneId: type === 'move' ? fallbackTargetScene : undefined,
      soundUrl: '',
      soundTitle: '',
    };

    commitScenesChange((prev) =>
      prev.map((s) =>
        s.id === activeScene.id ? { ...s, pins: [...s.pins, newPin] } : s
      )
    );
    setSelectedPinId(newPin.id);
    triggerToast(
      `${
        type === 'clue' ? '🔍 단서' : type === 'lock' ? '🔒 자물쇠' : '🚪 이동'
      } 핀이 캔버스에 추가되었습니다.`
    );
  };

  const handleUpdateSelectedPin = (patch: Partial<Pin>) => {
    if (!selectedPin) return;
    commitScenesChange((prev) =>
      prev.map((s) => {
        if (s.id !== activeScene.id) return s;
        return {
          ...s,
          pins: s.pins.map((p) =>
            p.id === selectedPin.id ? { ...p, ...patch } : p
          ),
        };
      })
    );
  };

  // ============================================================================
  // Canvas Zoom, Pan & Pin Drag-and-Drop Handlers (With Undo Snapshot on Drag)
  // ============================================================================
  const handleCanvasWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((prev) =>
      Number(Math.min(2.8, Math.max(0.4, prev + zoomFactor)).toFixed(2))
    );
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (draggingPinId) return;
    setIsPanning(true);
    panStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handlePinMouseDown = (
    e: React.MouseEvent<HTMLButtonElement>,
    pinId: string
  ) => {
    e.stopPropagation();
    setSelectedPinId(pinId);
    dragSnapshotRef.current = cloneScenes(scenes);
    setDraggingPinId(pinId);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (draggingPinId && imageContainerRef.current) {
      const rect = imageContainerRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const rawX = ((e.clientX - rect.left) / rect.width) * 100;
        const rawY = ((e.clientY - rect.top) / rect.height) * 100;
        const clampedX = Math.round(Math.min(96, Math.max(4, rawX)) * 10) / 10;
        const clampedY = Math.round(Math.min(96, Math.max(4, rawY)) * 10) / 10;

        setScenes((prev) =>
          prev.map((s) => {
            if (s.id !== activeScene.id) return s;
            return {
              ...s,
              pins: s.pins.map((p) =>
                p.id === draggingPinId ? { ...p, x: clampedX, y: clampedY } : p
              ),
            };
          })
        );
      }
      return;
    }

    if (isPanning) {
      setPan({
        x: e.clientX - panStartRef.current.x,
        y: e.clientY - panStartRef.current.y,
      });
    }
  };

  const handleCanvasMouseUp = () => {
    if (draggingPinId && dragSnapshotRef.current) {
      const snapshot = dragSnapshotRef.current;
      const beforePin = snapshot
        .find((s) => s.id === activeScene.id)
        ?.pins.find((p) => p.id === draggingPinId);
      const afterPin = scenes
        .find((s) => s.id === activeScene.id)
        ?.pins.find((p) => p.id === draggingPinId);

      if (
        beforePin &&
        afterPin &&
        (beforePin.x !== afterPin.x || beforePin.y !== afterPin.y)
      ) {
        setHistoryPast((past) => [...past.slice(-39), snapshot]);
        setHistoryFuture([]);
      }
      dragSnapshotRef.current = null;
    }
    setDraggingPinId(null);
    setIsPanning(false);
  };

  const handleResetCanvasView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // ============================================================================
  // Media Library Selection Handler (Bottom Panel)
  // ============================================================================
  const handleSelectMediaAsset = (asset: MediaAsset) => {
    if (asset.category === 'background') {
      commitScenesChange((prev) =>
        prev.map((s) =>
          s.id === activeScene.id ? { ...s, backgroundUrl: asset.url } : s
        )
      );
      triggerToast(
        `배경 이미지 '${asset.title}'이(가) 현재 씬에 적용되었습니다.`
      );
    } else if (asset.category === 'clue') {
      if ((activeScene.sceneType || 'explore') === 'story') {
        const dlgs = activeScene.dialogues || [];
        const safeIdx = Math.min(selectedDialogueIndex, Math.max(0, dlgs.length - 1));
        if (dlgs[safeIdx]) {
          handleUpdateDialogue(safeIdx, {
            overlayImageUrl: asset.url,
            hideOverlay: false,
          });
          setShowCluePickerHighlight(false);
          triggerToast(
            `대사 #${safeIdx + 1}의 배경 위 이미지로 '${asset.title}'이(가) 적용되었습니다.`
          );
        }
      } else if (selectedPin && selectedPin.type === 'clue') {
        handleUpdateSelectedPin({ popupImageUrl: asset.url });
        setShowCluePickerHighlight(false);
        triggerToast(
          `'${selectedPin.name}' 단서 핀에 '${asset.title}' 팝업 이미지가 등록되었습니다.`
        );
      } else {
        const newPin: Pin = {
          id: `pin-${Date.now()}`,
          name: asset.title,
          type: 'clue',
          x: 50,
          y: 50,
          description: '',
          popupImageUrl: asset.url,
          soundUrl: '',
          soundTitle: '',
        };
        commitScenesChange((prev) =>
          prev.map((s) =>
            s.id === activeScene.id ? { ...s, pins: [...s.pins, newPin] } : s
          )
        );
        setSelectedPinId(newPin.id);
        triggerToast(
          `'${asset.title}' 이미지를 포함한 새 단서 핀이 생성되었습니다.`
        );
      }
    } else if (asset.category === 'audio') {
      if (asset.audioSubType === 'bgm') {
        handleUpdateSceneBgm(asset.url, asset.title);
      } else {
        if (selectedPin) {
          handleUpdateSelectedPin({
            soundUrl: asset.url,
            soundTitle: asset.title,
          });
          playAudioSource(asset.url, false);
          triggerToast(
            `'${selectedPin.name}' 핀의 효과음으로 '${asset.title}'이(가) 설정되었습니다.`
          );
        } else {
          playAudioSource(asset.url, false);
          triggerToast(
            `효과음 '${asset.title}' 미리듣기 중입니다. 핀을 선택하면 해당 핀에 적용됩니다.`
          );
        }
      }
    }
  };

  // ============================================================================
  // Header Actions (Save, Test Play, Deploy)
  // ============================================================================
  const uploadAllPendingAssets = async (): Promise<Scene[]> => {
    const uploadedCache = new Map<string, string>();

    const uploadAssetIfNeeded = async (
      url: string | undefined,
      folder: string
    ): Promise<string> => {
      if (!url || !url.startsWith('data:')) return url || '';
      const cached = uploadedCache.get(url);
      if (cached) return cached;

      const res = await fetch(url);
      const blob = await res.blob();
      const mime = blob.type || 'application/octet-stream';
      const extMap: Record<string, string> = {
        'image/png': 'png',
        'image/jpeg': 'jpg',
        'image/webp': 'webp',
        'image/gif': 'gif',
        'audio/mpeg': 'mp3',
        'audio/mp3': 'mp3',
        'audio/wav': 'wav',
        'audio/ogg': 'ogg',
        'audio/mp4': 'm4a',
      };
      const ext =
        (extMap[mime] || mime.split('/')[1] || 'bin')
          .replace(/[^a-z0-9]/gi, '')
          .slice(0, 8) || 'bin';
      const fileName = `${folder}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 9)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('escape-assets')
        .upload(fileName, blob, { contentType: mime, upsert: false });

      if (uploadError) {
        throw new Error(`파일 업로드 실패: ${uploadError.message}`);
      }

      const { data: pubData } = supabase.storage
        .from('escape-assets')
        .getPublicUrl(fileName);

      uploadedCache.set(url, pubData.publicUrl);
      return pubData.publicUrl;
    };

    const publishedScenes: Scene[] = [];
    for (const scene of scenes) {
      const bgUrl = await uploadAssetIfNeeded(scene.backgroundUrl, 'backgrounds');
      const bgmUrl = await uploadAssetIfNeeded(scene.bgmUrl, 'bgm');

      const publishedPins: Pin[] = [];
      for (const pin of scene.pins) {
        const popupUrl = await uploadAssetIfNeeded(pin.popupImageUrl, 'clues');
        const sfxUrl = await uploadAssetIfNeeded(pin.soundUrl, 'sfx');
        publishedPins.push({
          ...pin,
          popupImageUrl: popupUrl || undefined,
          soundUrl: sfxUrl || undefined,
        });
      }

      let publishedDialogues: StoryDialogue[] | undefined = undefined;
      if (scene.dialogues && scene.dialogues.length > 0) {
        publishedDialogues = [];
        for (const dlg of scene.dialogues) {
          const overlayUrl = await uploadAssetIfNeeded(dlg.overlayImageUrl, 'overlays');
          const dlgSfxUrl = await uploadAssetIfNeeded(dlg.soundUrl, 'sfx');
          publishedDialogues.push({
            ...dlg,
            overlayImageUrl: overlayUrl || undefined,
            soundUrl: dlgSfxUrl || undefined,
          });
        }
      }

      publishedScenes.push({
        ...scene,
        backgroundUrl: bgUrl,
        bgmUrl: bgmUrl || undefined,
        pins: publishedPins,
        dialogues: publishedDialogues,
      });
    }
    return publishedScenes;
  };

  const handleSaveProject = async () => {
    if (isSavingDraft || isDeploying) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setAuthError(null);
      setIsAuthModalOpen(true);
      triggerToast('임시저장하려면 먼저 로그인해 주세요. (작업 내용은 그대로 유지됩니다)');
      return;
    }

    setIsSavingDraft(true);
    triggerToast('임시저장 중입니다...');

    try {
      const savedScenes = await uploadAllPendingAssets();
      const thumbnailUrl =
        savedScenes.find((s) => s.backgroundUrl)?.backgroundUrl || null;
      const authorName =
        user.user_metadata?.nickname ||
        user.email?.split('@')[0] ||
        '익명 제작자';
      const nextStatus: 'draft' | 'published' =
        editingGameId && editingGameStatus === 'published' ? 'published' : 'draft';

      const payload = {
        title: roomTitle.trim() || '제목 없는 방탈출',
        description: roomDescription.trim() || null,
        genre: roomGenre,
        difficulty: roomDifficulty,
        status: nextStatus,
        is_public: isPublicGame,
        thumbnail_url: thumbnailUrl,
        scenes: savedScenes,
      };

      if (editingGameId) {
        const { error } = await supabase
          .from('games')
          .update(payload)
          .eq('id', editingGameId)
          .eq('user_id', user.id);
        if (error) throw new Error(error.message);
      } else {
        const { data, error } = await supabase
          .from('games')
          .insert({
            ...payload,
            user_id: user.id,
            author_name: authorName,
          })
          .select('id')
          .single();
        if (error || !data) throw new Error(error?.message || '임시저장에 실패했습니다.');
        setEditingGameId(data.id);
        setEditingGameStatus('draft');
      }

      setScenes(savedScenes);
      const nowStr = new Date().toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      try {
        window.localStorage.removeItem(getAutosaveKey(editingGameId));
        window.localStorage.removeItem('enteroom_autosave_new');
      } catch {
        // Ignore storage error
      }
      setHasUnsavedChanges(false);
      setLastSavedAt(`${nowStr} 저장됨`);
      triggerToast(
        nextStatus === 'draft'
          ? '💾 임시저장 완료! 마이페이지에서 언제든 이어서 만들 수 있어요.'
          : '💾 변경사항이 저장되었습니다.'
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : '임시저장 중 오류가 발생했습니다.';
      triggerToast(`저장 실패: ${msg}`);
    } finally {
      setIsSavingDraft(false);
    }
  };

  const hasAnyExploreScene = scenes.some(
    (s) => (s.sceneType || 'explore') === 'explore'
  );

  const handleStartTestPlay = () => {
    stopPreviewAudio();
    playBgmUrlRef.current = '';
    setPlaySceneId(activeScene.id);
    setPlayDialogueIndex(0);
    setPlayActivePin(null);
    setPlayPasswordInput('');
    setPlayFeedback(null);
    setUnlockedPinIds([]);
    setPlayStartTime(Date.now());
    setElapsedSeconds(0);
    setIsEscaped(false);
    setPlayEndingInfo(null);
    setClearSeconds(0);
    setIsPlaySceneHintOpen(false);
    setIsPlayLockHintOpen(false);
    setHintUsedCount(0);
    setRevealedHintKeys([]);
    setIsTestPlayOpen(true);
    if ((activeScene.sceneType || 'explore') === 'story') {
      const firstSfx = activeScene.dialogues?.[0]?.soundUrl;
      if (firstSfx) playAudioSource(firstSfx, false);
    }
  };

  const enterPlayScene = (targetSceneId: string) => {
    const dest = scenes.find((s) => s.id === targetSceneId);
    if (!dest) {
      triggerToast('이동할 씬이 지정되지 않았거나 삭제되었습니다.');
      return;
    }
    setPlaySceneId(dest.id);
    setPlayDialogueIndex(0);
    setPlayActivePin(null);
    setPlayFeedback(null);
    setIsPlaySceneHintOpen(false);
    if ((dest.sceneType || 'explore') === 'story') {
      const firstSfx = dest.dialogues?.[0]?.soundUrl;
      if (firstSfx) playAudioSource(firstSfx, false);
    }
  };

  // Timer automatically pauses during Story Scenes and ticks only during Explore Scenes
  useEffect(() => {
    if (!isTestPlayOpen || isEscaped) return;
    const playScene = scenes.find((s) => s.id === playSceneId) || scenes[0];
    if ((playScene?.sceneType || 'explore') !== 'explore') return;

    const intervalId = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(intervalId);
  }, [isTestPlayOpen, isEscaped, playSceneId, scenes]);

  const formatPlayTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    if (mins > 0) {
      return `${mins}분 ${String(secs).padStart(2, '0')}초`;
    }
    return `${secs}초`;
  };

  const validateBeforePublish = (): boolean => {
    const validSceneIds = new Set(scenes.map((s) => s.id));

    for (const scene of scenes) {
      const sType = scene.sceneType || 'explore';
      if (sType === 'explore') {
        for (const pin of scene.pins) {
          if (pin.type === 'lock' && !(pin.quizAnswer || '').trim()) {
            setActiveSceneId(scene.id);
            setSelectedPinId(pin.id);
            triggerToast(
              `⚠️ '${scene.title}'의 '${pin.name}' 자물쇠에 정답 비밀번호를 입력해 주세요!`
            );
            return false;
          }
        }
      } else {
        const endType = scene.storyEndType || 'next';
        if (endType === 'next') {
          if (!scene.nextSceneId || !validSceneIds.has(scene.nextSceneId)) {
            setActiveSceneId(scene.id);
            setSelectedPinId(null);
            triggerToast(
              `⚠️ 스토리 씬 '${scene.title}'의 [다음 이동할 씬]이 연결되지 않았습니다!`
            );
            return false;
          }
        } else if (endType === 'choices') {
          const choices = scene.choices || [];
          if (choices.length === 0) {
            setActiveSceneId(scene.id);
            setSelectedPinId(null);
            triggerToast(
              `⚠️ 스토리 씬 '${scene.title}'에 선택지를 1개 이상 추가해 주세요!`
            );
            return false;
          }
          for (const ch of choices) {
            if (!ch.targetSceneId || !validSceneIds.has(ch.targetSceneId)) {
              setActiveSceneId(scene.id);
              setSelectedPinId(null);
              triggerToast(
                `⚠️ '${scene.title}'의 선택지 '${ch.label || '이름 없음'}'에 이동할 씬이 연결되지 않았습니다!`
              );
              return false;
            }
          }
        }
      }
    }

    const hasEndingLock = scenes.some(
      (scene) =>
        (scene.sceneType || 'explore') === 'explore' &&
        scene.pins.some((pin) => pin.type === 'lock' && Boolean(pin.isEnding))
    );
    const hasEndingStory = scenes.some(
      (scene) =>
        (scene.sceneType || 'explore') === 'story' &&
        scene.storyEndType === 'ending'
    );

    if (!hasEndingLock && !hasEndingStory) {
      triggerToast(
        '⚠️ 엔딩이 없습니다! 자물쇠 핀의 [🏆 탈출 성공 (엔딩)] 또는 스토리 씬의 [🏆 엔딩으로 마무리]를 1개 이상 설정해 주세요.'
      );
      return false;
    }

    return true;
  };

  const handleOpenPublishForm = async () => {
    if (isDeploying || isSavingDraft) return;
    if (!validateBeforePublish()) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setAuthError(null);
      setIsAuthModalOpen(true);
      triggerToast('배포하려면 먼저 로그인해 주세요. (작업 내용은 그대로 유지됩니다)');
      return;
    }
    setIsPublishFormOpen(true);
  };

  const handleDeployProject = async () => {
    if (isDeploying) return;
    if (!agreedToPolicy) {
      triggerToast('⚠️ 저작권 및 부적절한 콘텐츠 금지 규정에 동의해 주세요.');
      return;
    }
    if (!validateBeforePublish()) {
      setIsPublishFormOpen(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setIsPublishFormOpen(false);
      setAuthError(null);
      setIsAuthModalOpen(true);
      triggerToast('배포하려면 먼저 로그인해 주세요. (작업 내용은 그대로 유지됩니다)');
      return;
    }

    stopPreviewAudio();
    setIsDeploying(true);
    triggerToast('이미지·오디오 업로드 및 배포를 진행 중입니다...');

    try {
      const publishedScenes = await uploadAllPendingAssets();
      const thumbnailUrl =
        publishedScenes.find((s) => s.backgroundUrl)?.backgroundUrl || null;

      const authorName =
        user.user_metadata?.nickname ||
        user.email?.split('@')[0] ||
        '익명 제작자';

      const payload = {
        title: roomTitle.trim() || '제목 없는 방탈출',
        description: roomDescription.trim() || null,
        genre: roomGenre,
        difficulty: roomDifficulty,
        status: 'published',
        is_public: isPublicGame,
        thumbnail_url: thumbnailUrl,
        scenes: publishedScenes,
      };

      const wasPublished = Boolean(editingGameId && editingGameStatus === 'published');
      let savedId: string | null = null;
      if (editingGameId) {
        const { data, error } = await supabase
          .from('games')
          .update(payload)
          .eq('id', editingGameId)
          .eq('user_id', user.id)
          .select('id')
          .single();
        if (error || !data) {
          throw new Error(error?.message || '게임 수정 저장에 실패했습니다. 본인 게임인지 확인해 주세요.');
        }
        savedId = data.id;
      } else {
        const { data, error } = await supabase
          .from('games')
          .insert({
            ...payload,
            user_id: user.id,
            author_name: authorName,
          })
          .select('id')
          .single();
        if (error || !data) {
          throw new Error(error?.message || '게임 저장에 실패했습니다.');
        }
        savedId = data.id;
        setEditingGameId(data.id);
      }

      try {
        window.localStorage.removeItem(getAutosaveKey(editingGameId));
        window.localStorage.removeItem('enteroom_autosave_new');
      } catch {
        // Ignore storage error
      }
      setHasUnsavedChanges(false);
      setEditingGameStatus('published');
      setScenes(publishedScenes);
      const shareUrl = `${window.location.origin}/game/${savedId}`;
      setDeployedUrl(shareUrl);
      setIsPublishFormOpen(false);
      setIsDeployModalOpen(true);
      triggerToast(
        wasPublished
          ? '💾 방탈출 수정 사항이 저장되었습니다!'
          : '🚀 방탈출이 성공적으로 배포되었습니다!'
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.';
      console.error('[방탈출 배포 오류]:', err);
      triggerToast(`배포 실패: ${msg}`);
    } finally {
      setIsDeploying(false);
    }
  };

  // ============================================================================
  // Test Play Modal Interaction (Invisible Clickable Pins + SFX Trigger)
  // ============================================================================
  const currentPlayScene =
    scenes.find((s) => s.id === playSceneId) || scenes[0];

  const handleRevealHint = (hintKey: string) => {
    if (!revealedHintKeys.includes(hintKey)) {
      setRevealedHintKeys((prev) => [...prev, hintKey]);
      setHintUsedCount((c) => c + 1);
    }
  };

  const handlePlayPinClick = (pin: Pin) => {
    setPlayFeedback(null);
    setPlayPasswordInput('');
    setIsPlayLockHintOpen(false);

    if (pin.soundUrl) {
      playAudioSource(pin.soundUrl, false);
    }

    if (pin.type === 'move') {
      const destScene = scenes.find((s) => s.id === pin.targetSceneId);
      if (destScene) {
        enterPlayScene(destScene.id);
        triggerToast(`🚪 '${destScene.title}'(으)로 이동했습니다.`);
      } else {
        triggerToast('도착할 씬이 지정되지 않았거나 삭제되었습니다.');
      }
      return;
    }

    if (
      pin.type === 'lock' &&
      !pin.isEnding &&
      pin.targetSceneId &&
      unlockedPinIds.includes(pin.id)
    ) {
      const destScene = scenes.find((s) => s.id === pin.targetSceneId);
      if (destScene) {
        if (!pin.soundUrl) {
          playAudioSource('/audio/sfx/sfx-door.mp3', false);
        }
        enterPlayScene(destScene.id);
        triggerToast(`🚪 '${destScene.title}'(으)로 이동했습니다.`);
        return;
      }
    }

    setPlayActivePin(pin);
  };

  const handleCheckLockAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playActivePin || playActivePin.type !== 'lock') return;
    const expected = (playActivePin.quizAnswer || '').trim().toLowerCase();
    const actual = playPasswordInput.trim().toLowerCase();

    if (expected && actual === expected) {
      if (!unlockedPinIds.includes(playActivePin.id)) {
        setUnlockedPinIds((prev) => [...prev, playActivePin.id]);
      }
      setPlayFeedback({
        type: 'success',
        message:
          playActivePin.unlockMessage ||
          '정답입니다! 자물쇠가 성공적으로 해제되었습니다.',
      });
      if (playActivePin.isEnding) {
        playAudioSource('/audio/sfx/sfx-clear.mp3', false);
        setClearSeconds(Math.max(1, elapsedSeconds));
        setCopiedEndingCoupon(false);
        setPlayEndingInfo({
          emoji: '🎉',
          title: '탈출 성공!',
          message:
            playActivePin.unlockMessage ||
            '축하합니다! 모든 수수께끼를 풀고 탈출에 성공했습니다!',
          isStoryEnding: false,
          couponCode: playActivePin.endingCouponCode?.trim() || undefined,
          ctaLabel: playActivePin.endingCtaLabel?.trim() || undefined,
          ctaUrl: playActivePin.endingCtaUrl?.trim() || undefined,
        });
        setIsEscaped(true);
      } else {
        playAudioSource('/audio/sfx/sfx-unlock.mp3', false);
        if (playActivePin.targetSceneId) {
          const destScene = scenes.find(
            (s) => s.id === playActivePin.targetSceneId
          );
          if (destScene) {
            setTimeout(() => {
              enterPlayScene(destScene.id);
              triggerToast(`🔓 잠금이 풀려 '${destScene.title}'(으)로 이동했습니다!`);
            }, 900);
          }
        }
      }
    } else {
      playAudioSource('/audio/sfx/sfx-error.mp3', false);
      setPlayFeedback({
        type: 'error',
        message: '비밀번호가 일치하지 않습니다. 단서를 다시 확인해보세요.',
      });
    }
  };

  // Pin Badge Helpers (Editor Only)
  const getPinBadgeStyle = (type: PinType, isSelected: boolean) => {
    if (type === 'clue') {
      return isSelected
        ? 'bg-sky-500/90 border-white text-white ring-4 ring-sky-400/50 scale-110'
        : 'bg-slate-900/90 border-sky-400 text-sky-300 hover:bg-sky-950/90 hover:scale-105';
    }
    if (type === 'lock') {
      return isSelected
        ? 'bg-amber-500/90 border-white text-white ring-4 ring-amber-400/50 scale-110'
        : 'bg-slate-900/90 border-amber-400 text-amber-300 hover:bg-amber-950/90 hover:scale-105';
    }
    return isSelected
      ? 'bg-emerald-500/90 border-white text-white ring-4 ring-emerald-400/50 scale-110'
      : 'bg-slate-900/90 border-emerald-400 text-emerald-300 hover:bg-emerald-950/90 hover:scale-105';
  };

  const getPinIcon = (type: PinType) => {
    if (type === 'clue') return '🔍';
    if (type === 'lock') return '🔒';
    return '🚪';
  };

  const filteredAssets = mediaAssets.filter(
    (asset) => asset.category === mediaTab
  );
  const bgmAssets = mediaAssets.filter(
    (asset) => asset.category === 'audio' && asset.audioSubType === 'bgm'
  );
  const sfxAssets = mediaAssets.filter(
    (asset) => asset.category === 'audio' && asset.audioSubType === 'sfx'
  );

  return (
    <div
      className={`flex flex-col h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 select-none font-sans ${
        resizingPanel === 'left' || resizingPanel === 'right'
          ? 'cursor-col-resize'
          : resizingPanel === 'bottom'
          ? 'cursor-row-resize'
          : ''
      }`}
    >
      {/* ====================================================================
          HIDDEN FILE INPUTS FOR LOCAL IMAGE & AUDIO UPLOADS (NO URL INPUTS)
      ==================================================================== */}
      <input
        ref={libraryImageInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleUploadImagesToLibrary}
        className="hidden"
      />
      <input
        ref={libraryAudioInputRef}
        type="file"
        accept="audio/*"
        multiple
        onChange={handleUploadAudioToLibrary}
        className="hidden"
      />
      <input
        ref={bgFileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          readFilesAsDataUrls(e.target.files, (results) => {
            if (results[0]) {
              const title = results[0].name || '업로드 배경';
              const dataUrl = results[0].dataUrl;
              commitScenesChange((prev) =>
                prev.map((s) =>
                  s.id === activeScene.id
                    ? { ...s, backgroundUrl: dataUrl }
                    : s
                )
              );
              setMediaAssets((prev) => [
                ...prev,
                {
                  id: `asset-bg-${Date.now()}`,
                  title,
                  category: 'background',
                  tag: '배경 에셋',
                  url: dataUrl,
                },
              ]);
              triggerToast(`'${title}' 배경 이미지가 적용되었습니다.`);
            }
          });
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={storyOverlayFileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          readFilesAsDataUrls(e.target.files, (results) => {
            if (results[0]) {
              const title = results[0].name || '캐릭터/오버레이';
              const dataUrl = results[0].dataUrl;
              const dlgs = activeScene.dialogues || [];
              const safeIdx = Math.min(selectedDialogueIndex, Math.max(0, dlgs.length - 1));
              if (dlgs[safeIdx]) {
                handleUpdateDialogue(safeIdx, {
                  overlayImageUrl: dataUrl,
                  hideOverlay: false,
                });
              }
              setMediaAssets((prev) => [
                ...prev,
                {
                  id: `asset-overlay-${Date.now()}`,
                  title,
                  category: 'clue',
                  tag: '인물/소품',
                  url: dataUrl,
                },
              ]);
              triggerToast(`대사 #${safeIdx + 1}에 '${title}' 이미지가 적용되었습니다.`);
            }
          });
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={clueFileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          readFilesAsDataUrls(e.target.files, (results) => {
            if (results[0] && selectedPin?.type === 'clue') {
              const title = results[0].name || '업로드 단서';
              const dataUrl = results[0].dataUrl;
              handleUpdateSelectedPin({ popupImageUrl: dataUrl });
              setMediaAssets((prev) => [
                ...prev,
                {
                  id: `asset-clue-${Date.now()}`,
                  title,
                  category: 'clue',
                  tag: '단서 에셋',
                  url: dataUrl,
                },
              ]);
              triggerToast('단서 확대 팝업 이미지가 등록되었습니다.');
            }
          });
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={pinSfxFileInputRef}
        type="file"
        accept="audio/*"
        onChange={(e) => {
          readFilesAsDataUrls(e.target.files, (results) => {
            if (results[0] && selectedPin) {
              const title = results[0].name || '핀 효과음';
              const dataUrl = results[0].dataUrl;
              handleUpdateSelectedPin({
                soundUrl: dataUrl,
                soundTitle: title,
              });
              setMediaAssets((prev) => [
                ...prev,
                {
                  id: `asset-sfx-${Date.now()}`,
                  title,
                  category: 'audio',
                  audioSubType: 'sfx',
                  tag: '효과음(SFX)',
                  url: dataUrl,
                },
              ]);
              playAudioSource(dataUrl, false);
              triggerToast(`'${selectedPin.name}' 핀에 '${title}' 효과음이 등록되었습니다.`);
            }
          });
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={sceneBgmFileInputRef}
        type="file"
        accept="audio/*"
        onChange={(e) => {
          readFilesAsDataUrls(e.target.files, (results) => {
            if (results[0]) {
              const title = results[0].name || '씬 배경음악';
              const dataUrl = results[0].dataUrl;
              handleUpdateSceneBgm(dataUrl, title);
              setMediaAssets((prev) => [
                ...prev,
                {
                  id: `asset-bgm-${Date.now()}`,
                  title,
                  category: 'audio',
                  audioSubType: 'bgm',
                  tag: 'BGM',
                  url: dataUrl,
                },
              ]);
            }
          });
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* ====================================================================
          1. TOP HEADER BAR (With Undo ↶ / Redo ↷ Buttons Next to Save Status)
      ==================================================================== */}
      <header className="h-14 shrink-0 bg-slate-900/95 border-b border-slate-800 px-4 flex items-center justify-between z-30">
        {/* Left: Logo (Home Link) + Escape Room Title Input + Save Status + Undo/Redo (↶ / ↷) */}
        <div className="flex items-center gap-3">
          <a
            href="/"
            title="홈으로 돌아가기"
            className="block w-9 h-9 rounded-lg overflow-hidden border border-slate-700 hover:border-amber-400 transition-all shrink-0 shadow-md hover:scale-105"
          >
            <img
              src="/logo.png"
              alt="방탈출 에디터 로고"
              className="w-full h-full object-cover"
            />
          </a>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={roomTitle}
              onChange={(e) => setRoomTitle(e.target.value)}
              placeholder="방탈출 제목을 입력하세요"
              aria-label="방탈출 제목"
              className="bg-transparent hover:bg-slate-800/70 focus:bg-slate-800 text-slate-100 font-bold text-base px-2.5 py-1.5 rounded-md border border-transparent focus:border-sky-500 focus:outline-none transition-colors w-56 sm:w-72"
            />
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 bg-slate-800/80 px-2.5 py-1 rounded-full border border-slate-700/70">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              {lastSavedAt}
            </span>

            {/* Undo (↶) & Redo (↷) Buttons Next to '저장 전' */}
            <div className="flex items-center gap-1 ml-1">
              <button
                type="button"
                onClick={handleUndo}
                disabled={!canUndo}
                title="실행 취소 (Ctrl+Z)"
                aria-label="실행 취소"
                className={`w-7 h-7 rounded-md border text-sm font-bold flex items-center justify-center transition-colors ${
                  canUndo
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700 cursor-pointer'
                    : 'bg-slate-900 text-slate-600 border-slate-800 opacity-40 cursor-not-allowed'
                }`}
              >
                ↶
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={!canRedo}
                title="다시 실행 (Ctrl+Shift+Z)"
                aria-label="다시 실행"
                className={`w-7 h-7 rounded-md border text-sm font-bold flex items-center justify-center transition-colors ${
                  canRedo
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700 cursor-pointer'
                    : 'bg-slate-900 text-slate-600 border-slate-800 opacity-40 cursor-not-allowed'
                }`}
              >
                ↷
              </button>
            </div>
          </div>
        </div>

        {/* Right: [템플릿], [가이드], [로그인/유저], [임시저장], [▶ 테스트 플레이], [🚀 배포하기] */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsTemplateModalOpen(true)}
            className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-semibold transition-colors"
          >
            <span>📋</span>
            <span>초보자 템플릿</span>
          </button>
          <a
            href="/guide"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/80 text-xs font-medium transition-colors"
          >
            <span>📖</span>
            <span>AI 가이드</span>
          </a>
          {currentUser ? (
            <button
              type="button"
              onClick={async () => {
                await supabase.auth.signOut();
                triggerToast('로그아웃되었습니다.');
              }}
              title="클릭하여 로그아웃"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/80 text-xs font-medium transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="max-w-[90px] truncate">
                {currentUser.nickname || currentUser.email?.split('@')[0]}
              </span>
              <span className="text-slate-500">로그아웃</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setIsAuthModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-sky-300 border border-sky-500/40 text-xs font-semibold transition-colors"
            >
              로그인
            </button>
          )}
          <button
            type="button"
            onClick={handleSaveProject}
            disabled={isSavingDraft || isDeploying}
            className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-slate-800 text-slate-200 border border-slate-700 text-sm font-medium transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-60"
          >
            <span>{isSavingDraft ? '저장 중...' : '임시저장'}</span>
          </button>

          <button
            type="button"
            onClick={handleStartTestPlay}
            className="px-4 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-slate-950 font-semibold text-sm transition-colors flex items-center gap-1.5 shadow-md shadow-sky-500/20"
          >
            <span>▶</span>
            <span>테스트 플레이</span>
          </button>

          <button
            type="button"
            onClick={handleOpenPublishForm}
            disabled={isDeploying || isLoadingEdit}
            className={`px-4 py-1.5 rounded-lg text-white font-semibold text-sm transition-colors flex items-center gap-1.5 shadow-md border border-indigo-400/30 ${
              isDeploying
                ? 'bg-indigo-800 cursor-wait opacity-75'
                : 'bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 shadow-indigo-600/25'
            }`}
          >
            <span>{editingGameId && editingGameStatus === 'published' ? '💾' : '🚀'}</span>
            <span>
              {isDeploying
                ? editingGameId && editingGameStatus === 'published'
                  ? '저장 중...'
                  : '배포 중...'
                : editingGameId && editingGameStatus === 'published'
                ? '수정 저장'
                : '배포하기'}
            </span>
          </button>
        </div>
      </header>

      {/* Autosave Recovery Banner */}
      {autosaveDraft && (
        <div className="shrink-0 bg-amber-950/90 border-b border-amber-500/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <span>💾</span>
            <span className="truncate">
              <strong>자동저장된 작업</strong>이 있습니다 (
              {new Date(autosaveDraft.savedAt).toLocaleString('ko-KR', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
              {' · '}
              {autosaveDraft.roomTitle || '제목 없음'})
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRestoreAutosave}
              className="px-3 py-1 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold transition-colors"
            >
              복구하기
            </button>
            <button
              type="button"
              onClick={handleDiscardAutosave}
              className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold transition-colors"
            >
              무시
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          MAIN WORKSPACE BODY (Left Scene Panel + Center/Bottom + Right Inspector)
      ==================================================================== */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* ==================================================================
            2. LEFT PANEL: SCENE MANAGER (Resizable Width)
        ================================================================== */}
        <aside
          style={{ width: `${leftPanelWidth}px` }}
          onContextMenu={(e) => {
            e.preventDefault();
            setContextMenu({
              visible: true,
              x: e.clientX,
              y: e.clientY,
              targetSceneId: activeScene.id,
            });
          }}
          className="shrink-0 bg-slate-900 flex flex-col min-h-0 z-20"
        >
          {/* Panel Header */}
          <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-1.5 truncate">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                씬 관리자 (Scenes)
              </span>
              <span className="text-[11px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-semibold shrink-0">
                {scenes.length}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 shrink-0">
              {leftPanelWidth}px
            </span>
          </div>

          {/* Vertical Slide List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {scenes.map((scene, index) => {
              const isSelected = scene.id === activeScene.id;
              return (
                <div
                  key={scene.id}
                  onClick={() => {
                    setActiveSceneId(scene.id);
                    setSelectedPinId(scene.pins[0]?.id || null);
                    setSelectedDialogueIndex(0);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setContextMenu({
                      visible: true,
                      x: e.clientX,
                      y: e.clientY,
                      targetSceneId: scene.id,
                    });
                  }}
                  className={`group relative rounded-xl p-2 transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-slate-800/90 border-sky-500 shadow-lg shadow-sky-500/10 ring-1 ring-sky-500/40'
                      : 'bg-slate-950/60 border-slate-800/90 hover:border-slate-700 hover:bg-slate-800/40'
                  }`}
                >
                  {/* Top Row: Slide Number + Quick Action Icons (Duplicate & Delete) */}
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md text-[11px] font-bold flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {index + 1}
                      </span>
                      <span className="text-xs font-medium text-slate-200 truncate">
                        {scene.title}
                      </span>
                    </div>

                    {/* Slide Duplicate & Delete Buttons */}
                    <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleDuplicateScene(scene.id, e)}
                        title="씬 복제"
                        aria-label={`${scene.title} 복제`}
                        className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-sky-300 transition-colors"
                      >
                        <svg
                          className="w-3.5 h-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <rect x="9" y="9" width="13" height="13" rx="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteScene(scene.id, e)}
                        title="씬 삭제"
                        aria-label={`${scene.title} 삭제`}
                        className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors"
                      >
                        <svg
                          className="w-3.5 h-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Slide Thumbnail Preview */}
                  <div className="relative h-24 w-full rounded-lg overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
                    {scene.backgroundUrl ? (
                      <img
                        src={scene.backgroundUrl}
                        alt={scene.title}
                        className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-300"
                        draggable={false}
                      />
                    ) : (
                      <span className="text-[11px] text-slate-600">
                        배경 미지정
                      </span>
                    )}
                    {/* Mini Pin Dots Preview on Slide */}
                    {scene.pins.map((p) => (
                      <span
                        key={p.id}
                        style={{ left: `${p.x}%`, top: `${p.y}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border border-white shadow ${
                          p.type === 'clue'
                            ? 'bg-sky-400'
                            : p.type === 'lock'
                            ? 'bg-amber-400'
                            : 'bg-emerald-400'
                        }`}
                      />
                    ))}
                    {scene.bgmTitle && (
                      <div className="absolute bottom-1 left-1.5 bg-indigo-950/90 px-1.5 py-0.5 rounded text-[10px] text-indigo-300 border border-indigo-700/60 truncate max-w-[110px]">
                        🎵 {scene.bgmTitle}
                      </div>
                    )}
                    <div
                      className={`absolute top-1 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                        (scene.sceneType || 'explore') === 'story'
                          ? 'bg-fuchsia-950/90 text-fuchsia-300 border-fuchsia-500/40'
                          : 'bg-sky-950/90 text-sky-300 border-sky-500/40'
                      }`}
                    >
                      {(scene.sceneType || 'explore') === 'story' ? '📖 스토리' : '🔍 탐색'}
                    </div>
                    <div className="absolute bottom-1 right-1.5 bg-slate-950/85 backdrop-blur-sm px-1.5 py-0.5 rounded text-[10px] text-slate-300 border border-slate-800">
                      {(scene.sceneType || 'explore') === 'story'
                        ? `대사 ${(scene.dialogues || []).length}줄`
                        : `핀 ${scene.pins.length}개`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Add Scene Buttons (Explore vs Story) */}
          <div className="p-3 border-t border-slate-800 bg-slate-900/90 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleAddScene('explore')}
              className="py-2 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-slate-800 border border-slate-700 hover:border-sky-500/50 text-sky-200 text-[11px] font-semibold flex items-center justify-center gap-1 transition-all shadow-sm"
            >
              <span>+ 🔍</span>
              <span>탐색 씬</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddScene('story')}
              className="py-2 px-2 rounded-lg bg-fuchsia-950/40 hover:bg-fuchsia-900/50 active:bg-fuchsia-950 border border-fuchsia-500/40 hover:border-fuchsia-400 text-fuchsia-200 text-[11px] font-semibold flex items-center justify-center gap-1 transition-all shadow-sm"
            >
              <span>+ 📖</span>
              <span>스토리 씬</span>
            </button>
          </div>
        </aside>

        {/* LEFT RESIZE HANDLE */}
        <div
          onMouseDown={(e) => handleStartResize('left', e)}
          title="드래그하여 좌측 패널 너비 조절"
          className={`w-1.5 shrink-0 cursor-col-resize flex items-center justify-center transition-colors z-30 ${
            resizingPanel === 'left'
              ? 'bg-sky-500'
              : 'bg-slate-800/80 hover:bg-sky-500/60'
          }`}
        >
          <div className="w-0.5 h-8 rounded-full bg-slate-600" />
        </div>

        {/* ==================================================================
            CENTER COLUMN: 5. MAIN CANVAS + 3. BOTTOM MEDIA LIBRARY
        ================================================================== */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-slate-950">
          {/* 5. CENTER INTERACTIVE CANVAS */}
          <main className="relative flex-1 min-h-0 overflow-hidden bg-slate-950 flex flex-col">
            {/* Subtle Top Canvas Status Overlay */}
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none z-20">
              <div className="pointer-events-auto flex items-center gap-2 bg-slate-900/90 backdrop-blur-md border border-slate-800 px-3 py-1.5 rounded-lg shadow-lg">
                <span className="text-xs font-semibold text-sky-400">
                  {activeScene.title}
                </span>
                <span className="text-slate-600">|</span>
                <span className="text-xs text-slate-400">
                  휠: 확대/축소 · 배경 드래그: 이동 · 핀 선택 후 Delete: 빠른 삭제
                </span>
              </div>

              {/* Zoom & Reset Controls */}
              <div className="pointer-events-auto flex items-center gap-1 bg-slate-900/90 backdrop-blur-md border border-slate-800 p-1 rounded-lg shadow-lg">
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Number(Math.max(0.4, z - 0.15).toFixed(2)))
                  }
                  className="w-7 h-7 rounded hover:bg-slate-800 text-slate-300 font-bold text-sm"
                  title="축소"
                >
                  −
                </button>
                <span className="px-2 text-xs font-mono text-slate-200 min-w-[52px] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Number(Math.min(2.8, z + 0.15).toFixed(2)))
                  }
                  className="w-7 h-7 rounded hover:bg-slate-800 text-slate-300 font-bold text-sm"
                  title="확대"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={handleResetCanvasView}
                  className="px-2 h-7 rounded hover:bg-slate-800 text-xs text-slate-400 hover:text-slate-200 border-l border-slate-800 ml-0.5"
                  title="시야 초기화"
                >
                  초기화
                </button>
              </div>
            </div>

            {/* Interactive Pan & Zoom Viewport */}
            <div
              ref={canvasViewportRef}
              onWheel={handleCanvasWheel}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              onMouseLeave={handleCanvasMouseUp}
              style={{
                backgroundImage:
                  'radial-gradient(rgba(148, 163, 184, 0.12) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
              className={`flex-1 w-full h-full flex items-center justify-center overflow-hidden ${
                draggingPinId
                  ? 'cursor-grabbing'
                  : isPanning
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
              }`}
            >
              {/* Transform Layer */}
              <div
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: 'center center',
                }}
                className="transition-transform duration-75 ease-out"
              >
                {/* Scene Stage Container (Auto-fits any image aspect ratio: 16:9, 1:1, 9:16) */}
                <div
                  ref={imageContainerRef}
                  className={`relative rounded-2xl overflow-hidden shadow-2xl border-2 border-slate-800 bg-slate-900 select-none flex items-center justify-center ${
                    activeScene.backgroundUrl
                      ? 'w-fit h-fit'
                      : 'w-[640px] h-[420px]'
                  }`}
                >
                  {activeScene.backgroundUrl ? (
                    <img
                      src={activeScene.backgroundUrl}
                      alt={activeScene.title}
                      className="block max-w-[780px] max-h-[540px] w-auto h-auto pointer-events-none select-none"
                      draggable={false}
                    />
                  ) : (
                    <div className="p-8 text-center space-y-3 max-w-xs">
                      <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-2xl">
                        🖼️
                      </div>
                      <p className="text-sm font-semibold text-slate-300">
                        배경 이미지가 아직 설정되지 않았습니다
                      </p>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        우측 패널 또는 하단 미디어 라이브러리에서 배경 이미지를
                        업로드해 선택하세요.
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          bgFileInputRef.current?.click();
                        }}
                        className="px-3.5 py-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 text-xs font-semibold transition-colors"
                      >
                        + 내 컴퓨터에서 배경 이미지 선택
                      </button>
                    </div>
                  )}

                  {/* Story Scene Overlay Preview (Character / Prop on top of Background) */}
                  {(activeScene.sceneType || 'explore') === 'story' && (() => {
                    const resolved = resolveOverlayAtDialogueIndex(
                      activeScene.dialogues,
                      selectedDialogueIndex
                    );
                    if (!resolved) return null;
                    const vertCls = getOverlayVerticalClass(
                      resolved.position,
                      resolved.style
                    );
                    const posCls = getOverlayPositionClass(resolved.position);
                    const sizeCls = getOverlaySizeClass(resolved.size, resolved.style);
                    return resolved.style === 'card' ? (
                      <img
                        src={resolved.url}
                        alt="오버레이 이미지"
                        className={`pointer-events-none select-none absolute ${vertCls} ${posCls} ${sizeCls} w-auto max-w-[75%] object-contain rounded-2xl border-2 border-white/25 shadow-2xl bg-slate-950/70`}
                        draggable={false}
                      />
                    ) : (
                      <img
                        src={resolved.url}
                        alt="캐릭터 스탠딩"
                        className={`pointer-events-none select-none absolute ${vertCls} ${posCls} ${sizeCls} w-auto max-w-[85%] object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.65)]`}
                        draggable={false}
                      />
                    );
                  })()}

                  {/* Placed Pins Overlay (Visible in Editor Mode — Explore Scenes Only) */}
                  {(activeScene.sceneType || 'explore') === 'explore' &&
                    activeScene.pins.map((pin) => {
                    const isSelected = pin.id === selectedPinId;
                    const targetSceneName =
                      (pin.type === 'move' || (pin.type === 'lock' && !pin.isEnding)) &&
                      pin.targetSceneId
                        ? scenes.find((s) => s.id === pin.targetSceneId)?.title
                        : null;

                    return (
                      <button
                        key={pin.id}
                        type="button"
                        onMouseDown={(e) => handlePinMouseDown(e, pin.id)}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPinId(pin.id);
                        }}
                        style={{
                          left: `${pin.x}%`,
                          top: `${pin.y}%`,
                        }}
                        className={`group absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 flex items-center justify-center shadow-xl transition-transform cursor-grab active:cursor-grabbing ${getPinBadgeStyle(
                          pin.type,
                          isSelected
                        )}`}
                      >
                        <span className="text-xl leading-none select-none">
                          {getPinIcon(pin.type)}
                        </span>

                        {pin.soundUrl && (
                          <span
                            title={`효과음: ${pin.soundTitle || '설정됨'}`}
                            className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-500 border border-white text-[9px] flex items-center justify-center shadow"
                          >
                            🔊
                          </span>
                        )}

                        {/* Floating Pin Name Label */}
                        <span
                          className={`pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-md text-[11px] font-semibold border shadow-md transition-opacity ${
                            isSelected
                              ? 'bg-slate-950 text-white border-slate-600 opacity-100'
                              : 'bg-slate-950/90 text-slate-200 border-slate-800 opacity-90 group-hover:opacity-100'
                          }`}
                        >
                          {pin.name}
                          {targetSceneName ? ` → ${targetSceneName}` : ''}
                        </span>
                      </button>
                    );
                  })}

                  {/* Story Scene Dialogue Box Overlay Preview (Classic Game Feel) */}
                  {(activeScene.sceneType || 'explore') === 'story' && (() => {
                    const dlgs = activeScene.dialogues || [];
                    const safeIdx = Math.min(selectedDialogueIndex, Math.max(0, dlgs.length - 1));
                    const curDlg = dlgs[safeIdx];
                    const isLast = safeIdx >= dlgs.length - 1;
                    const endType = activeScene.storyEndType || 'next';
                    const isWhite = (activeScene.dialogueTheme || 'white') === 'white';
                    return (
                      <div
                        className={`absolute inset-x-3 bottom-3 z-20 rounded-xl backdrop-blur-md p-3.5 space-y-2 shadow-2xl border select-none ${
                          isWhite
                            ? 'bg-white/92 border-slate-300/90 text-slate-900'
                            : 'bg-slate-950/85 border-white/20 text-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          {curDlg?.speaker?.trim() ? (
                            <span
                              className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${
                                isWhite
                                  ? 'bg-slate-900 text-white'
                                  : 'bg-fuchsia-500/90 text-white'
                              }`}
                            >
                              {curDlg.speaker}
                            </span>
                          ) : (
                            <span
                              className={`text-[11px] font-semibold ${
                                isWhite ? 'text-slate-500' : 'text-slate-400'
                              }`}
                            >
                              📖 내레이션
                            </span>
                          )}
                          <div
                            className={`flex items-center gap-1 text-[11px] font-mono ${
                              isWhite ? 'text-slate-600' : 'text-slate-400'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDialogueIndex((i) => Math.max(0, i - 1));
                              }}
                              disabled={safeIdx === 0}
                              className={`px-1.5 py-0.5 rounded disabled:opacity-30 ${
                                isWhite
                                  ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                              }`}
                            >
                              ◀
                            </button>
                            <span>
                              {dlgs.length > 0 ? `${safeIdx + 1} / ${dlgs.length}` : '0 / 0'}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDialogueIndex((i) =>
                                  Math.min(dlgs.length - 1, i + 1)
                                );
                              }}
                              disabled={isLast}
                              className={`px-1.5 py-0.5 rounded disabled:opacity-30 ${
                                isWhite
                                  ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                              }`}
                            >
                              ▶
                            </button>
                          </div>
                        </div>
                        <p
                          className={`text-xs sm:text-sm leading-relaxed whitespace-pre-wrap min-h-[36px] ${
                            isWhite ? 'text-slate-900 font-medium' : 'text-slate-100'
                          }`}
                        >
                          {curDlg?.text?.trim()
                            ? curDlg.text
                            : '우측 Inspector에서 대사 내용을 입력하면 여기에 미리보기가 표시됩니다.'}
                        </p>
                        {isLast && endType === 'choices' && (activeScene.choices || []).length > 0 && (
                          <div className="pt-0.5 flex flex-wrap gap-1.5">
                            {(activeScene.choices || []).map((ch) => (
                              <span
                                key={ch.id}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                                  isWhite
                                    ? 'bg-slate-100 border-slate-300 text-slate-800'
                                    : 'bg-fuchsia-500/20 border-fuchsia-400/40 text-fuchsia-200'
                                }`}
                              >
                                🔀 {ch.label || '선택지'}
                              </span>
                            ))}
                          </div>
                        )}
                        {isLast && endType === 'ending' && (
                          <div className="pt-0.5 text-right">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                                isWhite
                                  ? 'bg-amber-100 border-amber-300 text-amber-900'
                                  : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                              }`}
                            >
                              {activeScene.endingEmoji || '🎉'} 엔딩: {activeScene.endingTitle || '이야기 완료'}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          </main>

          {/* BOTTOM RESIZE HANDLE */}
          <div
            onMouseDown={(e) => handleStartResize('bottom', e)}
            title="드래그하여 하단 미디어 패널 높이 조절"
            className={`h-1.5 shrink-0 cursor-row-resize flex items-center justify-center transition-colors z-30 ${
              resizingPanel === 'bottom'
                ? 'bg-sky-500'
                : 'bg-slate-800/80 hover:bg-sky-500/60'
            }`}
          >
            <div className="w-10 h-0.5 rounded-full bg-slate-600" />
          </div>

          {/* ==================================================================
              3. BOTTOM PANEL: MEDIA LIBRARY (Background, Clue, Music Tabs + Compact Scene BGM Selector)
          ================================================================== */}
          <section
            style={{ height: `${bottomPanelHeight}px` }}
            className={`shrink-0 bg-slate-900 transition-colors flex flex-col z-20 ${
              showCluePickerHighlight ? 'ring-2 ring-sky-500/40' : ''
            }`}
          >
            {/* Media Library Header: Left = 3 Tabs, Right = Compact Scene BGM Selector */}
            <div className="px-4 py-1.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mr-1">
                  미디어 라이브러리
                </span>

                {/* Tab 1: Background Images */}
                <button
                  type="button"
                  onClick={() => {
                    setMediaTab('background');
                    setShowCluePickerHighlight(false);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    mediaTab === 'background'
                      ? 'bg-sky-500 text-slate-950 shadow-sm'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <span>🖼️</span>
                  <span>배경 이미지</span>
                  <span className="text-[10px] opacity-80">
                    ({mediaAssets.filter((a) => a.category === 'background').length})
                  </span>
                </button>

                {/* Tab 2: Clue Images */}
                <button
                  type="button"
                  onClick={() => setMediaTab('clue')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    mediaTab === 'clue'
                      ? 'bg-sky-500 text-slate-950 shadow-sm'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <span>🔍</span>
                  <span>단서 이미지</span>
                  <span className="text-[10px] opacity-80">
                    ({mediaAssets.filter((a) => a.category === 'clue').length})
                  </span>
                </button>

                {/* Tab 3: Music (BGM & SFX) */}
                <button
                  type="button"
                  onClick={() => {
                    setMediaTab('audio');
                    setShowCluePickerHighlight(false);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    mediaTab === 'audio'
                      ? 'bg-indigo-500 text-white shadow-sm'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <span>🎵</span>
                  <span>음악 (BGM/효과음)</span>
                  <span className="text-[10px] opacity-80">
                    ({mediaAssets.filter((a) => a.category === 'audio').length})
                  </span>
                </button>
              </div>

              {/* Compact Current Scene BGM Insertion & Selection Bar */}
              <div className="flex items-center gap-1.5 bg-slate-950/90 border border-slate-800 px-2.5 py-1 rounded-lg">
                <span className="text-[11px] font-semibold text-indigo-300 shrink-0">
                  🎵 {activeScene.title} BGM:
                </span>
                <select
                  value={activeScene.bgmUrl || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) {
                      handleUpdateSceneBgm('', '');
                      return;
                    }
                    const preset = DEFAULT_BGM_PRESETS.find((p) => p.url === val);
                    if (preset) {
                      handleUpdateSceneBgm(preset.url, preset.title);
                      return;
                    }
                    const found = bgmAssets.find((a) => a.url === val);
                    if (found) {
                      handleUpdateSceneBgm(found.url, found.title);
                    }
                  }}
                  aria-label="현재 씬 BGM 선택"
                  className="bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-[11px] text-slate-200 focus:border-indigo-400 focus:outline-none max-w-[180px]"
                >
                  <option value="">BGM 없음</option>
                  {DEFAULT_BGM_PRESETS.map((preset) => (
                    <option key={preset.url} value={preset.url}>
                      {preset.title}
                    </option>
                  ))}
                  {bgmAssets.map((bgm) => (
                    <option key={bgm.id} value={bgm.url}>
                      🎵 {bgm.title}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => sceneBgmFileInputRef.current?.click()}
                  title="내 컴퓨터에서 이 씬의 BGM 오디오 파일 삽입"
                  className="px-2 py-0.5 rounded bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 text-indigo-300 text-[11px] font-semibold shrink-0 transition-colors"
                >
                  + BGM 삽입
                </button>

                {activeScene.bgmUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isPreviewingBgm) {
                        stopPreviewAudio();
                      } else {
                        setIsPreviewingBgm(true);
                        playAudioSource(activeScene.bgmUrl, false);
                      }
                    }}
                    title="현재 씬 BGM 미리듣기"
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-semibold shrink-0"
                  >
                    {isPreviewingBgm ? '■ 정지' : '▶ 확인'}
                  </button>
                )}
              </div>
            </div>

            {/* Horizontal Asset Grid */}
            <div className="flex-1 overflow-x-auto overflow-y-hidden px-4 py-2 flex items-center gap-3">
              {/* Upload Tile Inside Grid */}
              {mediaTab !== 'audio' ? (
                <button
                  type="button"
                  onClick={() => libraryImageInputRef.current?.click()}
                  className="shrink-0 w-32 h-full rounded-xl border border-dashed border-slate-700 hover:border-sky-400 bg-slate-950/60 hover:bg-slate-900/80 flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-sky-300 transition-colors"
                >
                  <span className="text-xl">+</span>
                  <span className="text-[11px] font-semibold">
                    {mediaTab === 'background' ? '배경 이미지 추가' : '단서 이미지 추가'}
                  </span>
                </button>
              ) : (
                <div className="shrink-0 flex gap-2 h-full">
                  <button
                    type="button"
                    onClick={() => {
                      setAudioUploadSubType('bgm');
                      setTimeout(() => libraryAudioInputRef.current?.click(), 0);
                    }}
                    className="w-28 h-full rounded-xl border border-dashed border-indigo-500/50 hover:border-indigo-400 bg-indigo-950/20 hover:bg-indigo-950/40 flex flex-col items-center justify-center gap-1 text-indigo-300 transition-colors"
                  >
                    <span className="text-lg">🎼</span>
                    <span className="text-[11px] font-semibold">+ 배경음악 추가</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAudioUploadSubType('sfx');
                      setTimeout(() => libraryAudioInputRef.current?.click(), 0);
                    }}
                    className="w-28 h-full rounded-xl border border-dashed border-amber-500/50 hover:border-amber-400 bg-amber-950/20 hover:bg-amber-950/40 flex flex-col items-center justify-center gap-1 text-amber-300 transition-colors"
                  >
                    <span className="text-lg">🔊</span>
                    <span className="text-[11px] font-semibold">+ 효과음 추가</span>
                  </button>
                </div>
              )}

              {/* Asset Cards */}
              {filteredAssets.length > 0 ? (
                filteredAssets.map((asset) => {
                  const isCurrentBg =
                    mediaTab === 'background' &&
                    activeScene.backgroundUrl === asset.url;
                  const isCurrentClueImg =
                    mediaTab === 'clue' &&
                    selectedPin?.type === 'clue' &&
                    selectedPin.popupImageUrl === asset.url;
                  const isCurrentAudio =
                    mediaTab === 'audio' &&
                    ((asset.audioSubType === 'bgm' &&
                      activeScene.bgmUrl === asset.url) ||
                      (asset.audioSubType === 'sfx' &&
                        selectedPin?.soundUrl === asset.url));

                  return (
                    <div
                      key={asset.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectMediaAsset(asset)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectMediaAsset(asset);
                        }
                      }}
                      className={`group relative shrink-0 w-36 h-full rounded-xl overflow-hidden border text-left flex flex-col bg-slate-950 transition-all cursor-pointer ${
                        isCurrentBg || isCurrentClueImg || isCurrentAudio
                          ? 'border-sky-400 ring-2 ring-sky-400/40'
                          : 'border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="relative flex-1 w-full overflow-hidden bg-slate-900 flex items-center justify-center">
                        {asset.category === 'audio' ? (
                          <div className="flex flex-col items-center justify-center gap-1">
                            <span className="text-2xl">
                              {asset.audioSubType === 'bgm' ? '🎼' : '🔊'}
                            </span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                asset.audioSubType === 'bgm'
                                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              }`}
                            >
                              {asset.tag}
                            </span>
                          </div>
                        ) : (
                          <img
                            src={asset.url}
                            alt={asset.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            draggable={false}
                          />
                        )}
                        {(isCurrentBg || isCurrentClueImg || isCurrentAudio) && (
                          <span className="absolute top-1.5 left-1.5 bg-sky-500 text-slate-950 text-[10px] font-bold px-1.5 py-0.5 rounded">
                            적용중
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleDeleteMediaAsset(asset.id, e)}
                          title="에셋 삭제"
                          className="opacity-0 group-hover:opacity-100 absolute top-1.5 right-1.5 w-5 h-5 rounded bg-slate-950/85 hover:bg-rose-600 text-slate-200 text-[10px] flex items-center justify-center transition-opacity"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="px-2.5 py-1.5 bg-slate-900/95 border-t border-slate-800 flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-200 truncate">
                          {asset.title}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex-1 h-full rounded-xl border border-dashed border-slate-800/80 bg-slate-950/30 flex items-center px-5 text-xs text-slate-500">
                  {mediaTab === 'background' &&
                    '좌측 [+ 배경 이미지 추가] 타일을 눌러 배경 이미지를 등록하세요.'}
                  {mediaTab === 'clue' &&
                    '좌측 [+ 단서 이미지 추가] 타일을 눌러 단서 팝업 이미지를 등록하세요.'}
                  {mediaTab === 'audio' &&
                    '좌측 [+ 배경음악 추가] 또는 [+ 효과음 추가] 타일을 눌러 오디오 파일을 등록하세요.'}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT RESIZE HANDLE */}
        <div
          onMouseDown={(e) => handleStartResize('right', e)}
          title="드래그하여 우측 Inspector 너비 조절"
          className={`w-1.5 shrink-0 cursor-col-resize flex items-center justify-center transition-colors z-30 ${
            resizingPanel === 'right'
              ? 'bg-sky-500'
              : 'bg-slate-800/80 hover:bg-sky-500/60'
          }`}
        >
          <div className="w-0.5 h-8 rounded-full bg-slate-600" />
        </div>

        {/* ==================================================================
            4. RIGHT PANEL: INSPECTOR PROPERTY EDITOR (No URL Inputs + SFX Support)
        ================================================================== */}
        <aside
          style={{ width: `${rightPanelWidth}px` }}
          className="shrink-0 bg-slate-900 flex flex-col min-h-0 z-20"
        >
          {/* Inspector Header */}
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-bold tracking-wide text-slate-100 truncate">
              Inspector (속성 편집기)
            </h2>
            <span className="text-[11px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded shrink-0">
              {rightPanelWidth}px
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {/* SECTION A: Scene Background Upload & Pin Creation Controls (No URL Input) */}
            <div className="space-y-4 bg-slate-950/60 p-4 rounded-xl border border-slate-800/90">
              {/* Scene Type Switcher (Explore vs Story) */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  씬 유형
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-900 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleSwitchSceneType('explore')}
                    className={`py-1.5 px-2 rounded-md text-xs font-bold transition-colors ${
                      (activeScene.sceneType || 'explore') === 'explore'
                        ? 'bg-sky-500 text-slate-950 shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    🔍 탐색 씬 (방탈출)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchSceneType('story')}
                    className={`py-1.5 px-2 rounded-md text-xs font-bold transition-colors ${
                      (activeScene.sceneType || 'explore') === 'story'
                        ? 'bg-fuchsia-500 text-white shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    📖 스토리 씬 (대화)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  현재 씬 이름
                </label>
                <input
                  type="text"
                  value={activeScene.title}
                  onChange={(e) =>
                    handleUpdateSceneTitle(activeScene.id, e.target.value)
                  }
                  className="w-full bg-slate-900 border border-slate-700/80 focus:border-sky-500 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none"
                />
              </div>

              {(activeScene.sceneType || 'explore') === 'explore' && (
                <div>
                  <label className="block text-xs font-semibold text-amber-300/90 mb-1.5">
                    💡 현재 씬 힌트 (선택)
                  </label>
                  <input
                    type="text"
                    value={activeScene.hint || ''}
                    onChange={(e) =>
                      handleUpdateSceneHint(activeScene.id, e.target.value)
                    }
                    placeholder="예: 모니터 포스트잇과 책상 위 사원증을 눌러보세요"
                    className="w-full bg-slate-900 border border-slate-700/80 focus:border-amber-400 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none"
                  />
                </div>
              )}

              {/* Background File Upload / Library Picker */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  배경 이미지 설정
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => bgFileInputRef.current?.click()}
                    className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-colors"
                  >
                    + 배경 파일 업로드
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMediaTab('background');
                      triggerToast(
                        '하단 미디어 라이브러리의 [배경 이미지] 탭에서 썸네일을 선택하세요.'
                      );
                    }}
                    className="py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-sky-300 border border-slate-700 text-xs font-semibold transition-colors"
                  >
                    하단 에셋에서 선택
                  </button>
                </div>
              </div>

              {/* Add Pin Buttons (Explore Scenes Only) */}
              {(activeScene.sceneType || 'explore') === 'explore' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2">
                    캔버스에 핀 추가
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddPin('clue')}
                      className="py-2 px-2.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                    >
                      <span>🔍</span>
                      <span>단서</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddPin('lock')}
                      className="py-2 px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                    >
                      <span>🔒</span>
                      <span>자물쇠</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddPin('move')}
                      className="py-2 px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                    >
                      <span>🚪</span>
                      <span>이동</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION B-STORY: Story Scene Dialogue, Overlay & Branching Inspector */}
            {(activeScene.sceneType || 'explore') === 'story' ? (() => {
              const dlgs = activeScene.dialogues || [];
              const safeIdx = Math.min(selectedDialogueIndex, Math.max(0, dlgs.length - 1));
              const curDlg = dlgs[safeIdx];
              const resolvedOverlay = resolveOverlayAtDialogueIndex(dlgs, safeIdx);
              const endType = activeScene.storyEndType || 'next';

              const dlgTheme = activeScene.dialogueTheme || 'white';
              return (
                <div className="space-y-5">
                  {/* Dialogue Box Theme Selector */}
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                    <span className="block text-[11px] font-bold text-slate-300">
                      🎨 대화창 스타일
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleUpdateStoryScene({ dialogueTheme: 'white' })}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition-colors ${
                          dlgTheme === 'white'
                            ? 'bg-white text-slate-950 border-white shadow'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        🤍 클래식 화이트
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateStoryScene({ dialogueTheme: 'dark' })}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition-colors ${
                          dlgTheme === 'dark'
                            ? 'bg-slate-800 text-white border-fuchsia-400 shadow'
                            : 'bg-slate-900 text-slate-400 border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        🌙 다크 글래스
                      </button>
                    </div>
                  </div>

                  {/* Dialogue List Tabs */}
                  <div className="p-3.5 rounded-xl bg-fuchsia-950/20 border border-fuchsia-500/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-fuchsia-300">
                        💬 스토리 대사 목록 ({dlgs.length}줄)
                      </span>
                      <button
                        type="button"
                        onClick={handleAddDialogue}
                        className="px-2.5 py-1 rounded-md bg-fuchsia-500/25 hover:bg-fuchsia-500/35 border border-fuchsia-400/40 text-fuchsia-200 text-[11px] font-bold transition-colors"
                      >
                        + 대사 추가
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {dlgs.map((d, i) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setSelectedDialogueIndex(i)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                            i === safeIdx
                              ? 'bg-fuchsia-500 text-white border-fuchsia-300 shadow'
                              : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-fuchsia-500/50'
                          }`}
                        >
                          #{i + 1} {d.speaker?.trim() ? d.speaker.slice(0, 6) : '내레이션'}
                        </button>
                      ))}
                    </div>

                    {curDlg && (
                      <div className="space-y-3 pt-2 border-t border-fuchsia-500/20">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-300">
                            대사 #{safeIdx + 1} 편집
                          </span>
                          {dlgs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteDialogue(safeIdx)}
                              className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold"
                            >
                              이 대사 삭제
                            </button>
                          )}
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            화자 이름 (비워두면 내레이션)
                          </label>
                          <input
                            type="text"
                            value={curDlg.speaker || ''}
                            onChange={(e) =>
                              handleUpdateDialogue(safeIdx, { speaker: e.target.value })
                            }
                            placeholder="예: 탐정 민수, 수상한 집사 (비워도 됨)"
                            className="w-full bg-slate-950 border border-slate-700 focus:border-fuchsia-400 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            대사 / 스토리 내용
                          </label>
                          <textarea
                            rows={3}
                            value={curDlg.text}
                            onChange={(e) =>
                              handleUpdateDialogue(safeIdx, { text: e.target.value })
                            }
                            placeholder="플레이어에게 보여줄 대사나 이야기를 입력하세요."
                            className="w-full bg-slate-950 border border-slate-700 focus:border-fuchsia-400 rounded-lg p-2.5 text-xs text-slate-100 focus:outline-none resize-none leading-relaxed"
                          />
                        </div>

                        {/* Overlay Image (Character Standing / Prop Card) with Auto-Inherit */}
                        <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-sky-300">
                              🧍 배경 위 인물/사진 (선택)
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                              {curDlg.hideOverlay
                                ? '퇴장/숨김'
                                : curDlg.overlayImageUrl
                                ? '새 이미지 지정'
                                : resolvedOverlay
                                ? '앞 대사 유지중'
                                : '없음'}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => storyOverlayFileInputRef.current?.click()}
                              className="py-1.5 px-2 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-[11px] font-semibold"
                            >
                              + 이미지 업로드
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setMediaTab('clue');
                                setShowCluePickerHighlight(true);
                                triggerToast('하단 [단서 이미지] 탭에서 이미지를 클릭하면 현재 대사에 적용됩니다.');
                              }}
                              className="py-1.5 px-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-semibold"
                            >
                              하단 에셋 선택
                            </button>
                          </div>

                          {(resolvedOverlay || curDlg.hideOverlay) && (
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateDialogue(safeIdx, {
                                    overlayImageUrl: undefined,
                                    hideOverlay: true,
                                  })
                                }
                                className="flex-1 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] font-semibold"
                              >
                                캐릭터 퇴장/숨기기
                              </button>
                              {(curDlg.overlayImageUrl || curDlg.hideOverlay) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateDialogue(safeIdx, {
                                      overlayImageUrl: undefined,
                                      hideOverlay: false,
                                    })
                                  }
                                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px]"
                                >
                                  앞 대사 유지
                                </button>
                              )}
                            </div>
                          )}

                          {resolvedOverlay && (
                            <div className="space-y-2 pt-1 border-t border-slate-800">
                              <div className="grid grid-cols-3 gap-1">
                                {(
                                  [
                                    { v: 'top-left', l: '왼쪽 위' },
                                    { v: 'top-center', l: '가운데 위' },
                                    { v: 'top-right', l: '오른쪽 위' },
                                    { v: 'left', l: '왼쪽' },
                                    { v: 'center', l: '가운데' },
                                    { v: 'right', l: '오른쪽' },
                                  ] as const
                                ).map((opt) => (
                                  <button
                                    key={opt.v}
                                    type="button"
                                    onClick={() =>
                                      handleUpdateDialogue(safeIdx, {
                                        overlayPosition: opt.v,
                                      })
                                    }
                                    className={`py-1 rounded text-[11px] font-semibold border ${
                                      resolvedOverlay.position === opt.v
                                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                                        : 'bg-slate-900 text-slate-400 border-slate-700'
                                    }`}
                                  >
                                    {opt.l}
                                  </button>
                                ))}
                              </div>
                              <div className="grid grid-cols-3 gap-1">
                                {(
                                  [
                                    { v: 'sm', l: '작게' },
                                    { v: 'md', l: '보통' },
                                    { v: 'lg', l: '크게' },
                                  ] as const
                                ).map((opt) => (
                                  <button
                                    key={opt.v}
                                    type="button"
                                    onClick={() =>
                                      handleUpdateDialogue(safeIdx, {
                                        overlaySize: opt.v,
                                      })
                                    }
                                    className={`py-1 rounded text-[11px] font-semibold border ${
                                      resolvedOverlay.size === opt.v
                                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                                        : 'bg-slate-900 text-slate-400 border-slate-700'
                                    }`}
                                  >
                                    {opt.l}
                                  </button>
                                ))}
                              </div>
                              <div className="grid grid-cols-2 gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateDialogue(safeIdx, {
                                      overlayStyle: 'standing',
                                    })
                                  }
                                  className={`py-1 rounded text-[11px] font-semibold border ${
                                    resolvedOverlay.style === 'standing'
                                      ? 'bg-fuchsia-500 text-white border-fuchsia-400'
                                      : 'bg-slate-900 text-slate-400 border-slate-700'
                                  }`}
                                >
                                  스탠딩 (투명 PNG)
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateDialogue(safeIdx, {
                                      overlayStyle: 'card',
                                    })
                                  }
                                  className={`py-1 rounded text-[11px] font-semibold border ${
                                    resolvedOverlay.style === 'card'
                                      ? 'bg-fuchsia-500 text-white border-fuchsia-400'
                                      : 'bg-slate-900 text-slate-400 border-slate-700'
                                  }`}
                                >
                                  카드 액자 (일반 사진)
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Dialogue SFX Selector */}
                        <div>
                          <label className="block text-[11px] text-indigo-300 mb-1">
                            🔊 이 대사 효과음 (선택)
                          </label>
                          <select
                            value={curDlg.soundUrl || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (!val) {
                                handleUpdateDialogue(safeIdx, {
                                  soundUrl: '',
                                  soundTitle: '',
                                });
                                return;
                              }
                              const preset = DEFAULT_SFX_PRESETS.find((p) => p.url === val);
                              if (preset) {
                                handleUpdateDialogue(safeIdx, {
                                  soundUrl: preset.url,
                                  soundTitle: preset.title,
                                });
                                playAudioSource(preset.url, false);
                                return;
                              }
                              const found = sfxAssets.find((a) => a.url === val);
                              if (found) {
                                handleUpdateDialogue(safeIdx, {
                                  soundUrl: found.url,
                                  soundTitle: found.title,
                                });
                                playAudioSource(found.url, false);
                              }
                            }}
                            className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-400 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none"
                          >
                            <option value="">효과음 없음</option>
                            {DEFAULT_SFX_PRESETS.map((preset) => (
                              <option key={preset.url} value={preset.url}>
                                {preset.title}
                              </option>
                            ))}
                            {sfxAssets.map((sfx) => (
                              <option key={sfx.id} value={sfx.url}>
                                🎵 {sfx.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Story Scene End Action (Next Scene / Branch Choices / Ending) */}
                  <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                    <span className="block text-xs font-bold text-slate-200">
                      🏁 대사가 끝난 뒤 동작
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { v: 'next', l: '▶ 다음 씬' },
                          { v: 'choices', l: '🔀 선택지' },
                          { v: 'ending', l: '🏆 엔딩' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          onClick={() => handleUpdateStoryScene({ storyEndType: opt.v })}
                          className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition-colors ${
                            endType === opt.v
                              ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                          }`}
                        >
                          {opt.l}
                        </button>
                      ))}
                    </div>

                    {endType === 'next' && (
                      <div className="space-y-2.5">
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            이동할 다음 씬
                          </label>
                          <select
                            value={activeScene.nextSceneId || ''}
                            onChange={(e) =>
                              handleUpdateStoryScene({ nextSceneId: e.target.value })
                            }
                            className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-400 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none"
                          >
                            <option value="">이동할 씬 선택...</option>
                            {scenes
                              .filter((s) => s.id !== activeScene.id)
                              .map((s) => (
                                <option key={s.id} value={s.id}>
                                  {(s.sceneType || 'explore') === 'story' ? '📖 ' : '🔍 '}
                                  {s.title}
                                </option>
                              ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            버튼 문구 (선택)
                          </label>
                          <input
                            type="text"
                            value={activeScene.nextButtonLabel || ''}
                            onChange={(e) =>
                              handleUpdateStoryScene({ nextButtonLabel: e.target.value })
                            }
                            placeholder="다음으로 ▶"
                            className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-400 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {endType === 'choices' && (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-slate-400">
                            선택지 버튼 (최대 4개)
                          </span>
                          <button
                            type="button"
                            onClick={handleAddChoice}
                            className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold"
                          >
                            + 선택지 추가
                          </button>
                        </div>
                        {(activeScene.choices || []).map((ch, cIdx) => (
                          <div
                            key={ch.id}
                            className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold text-emerald-300">
                                선택지 #{cIdx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteChoice(ch.id)}
                                className="text-[10px] text-rose-400 hover:text-rose-300"
                              >
                                삭제
                              </button>
                            </div>
                            <input
                              type="text"
                              value={ch.label}
                              onChange={(e) =>
                                handleUpdateChoice(ch.id, { label: e.target.value })
                              }
                              placeholder="버튼에 표시할 선택지 문구"
                              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100 focus:border-emerald-400 focus:outline-none"
                            />
                            <select
                              value={ch.targetSceneId || ''}
                              onChange={(e) =>
                                handleUpdateChoice(ch.id, { targetSceneId: e.target.value })
                              }
                              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-400 focus:outline-none"
                            >
                              <option value="">이동할 씬 선택...</option>
                              {scenes
                                .filter((s) => s.id !== activeScene.id)
                                .map((s) => (
                                  <option key={s.id} value={s.id}>
                                    → {(s.sceneType || 'explore') === 'story' ? '📖 ' : '🔍 '}
                                    {s.title}
                                  </option>
                                ))}
                            </select>
                          </div>
                        ))}
                        {(activeScene.choices || []).length === 0 && (
                          <p className="text-[11px] text-slate-500 text-center py-2">
                            [+ 선택지 추가]를 눌러 분기 버튼을 만들어 보세요.
                          </p>
                        )}
                      </div>
                    )}

                    {endType === 'ending' && (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-4 gap-2">
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">
                              이모지
                            </label>
                            <input
                              type="text"
                              value={activeScene.endingEmoji || '🎉'}
                              onChange={(e) =>
                                handleUpdateStoryScene({ endingEmoji: e.target.value })
                              }
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-center text-sm focus:border-amber-400 focus:outline-none"
                            />
                          </div>
                          <div className="col-span-3">
                            <label className="block text-[11px] text-slate-400 mb-1">
                              엔딩 제목 (해피/배드엔딩 등)
                            </label>
                            <input
                              type="text"
                              value={activeScene.endingTitle || ''}
                              onChange={(e) =>
                                handleUpdateStoryScene({ endingTitle: e.target.value })
                              }
                              placeholder="예: 해피엔딩 #1 / 배드엔딩"
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            엔딩 화면 마무리 메시지
                          </label>
                          <textarea
                            rows={2}
                            value={activeScene.endingMessage || ''}
                            onChange={(e) =>
                              handleUpdateStoryScene({ endingMessage: e.target.value })
                            }
                            placeholder="엔딩 축하 카드에 표시할 마무리 글을 입력하세요."
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none resize-none"
                          />
                        </div>

                        <div className="pt-2 border-t border-amber-500/20 space-y-2">
                          <span className="block text-[11px] font-bold text-emerald-300">
                            🎁 엔딩 보상 & 외부 링크 CTA (선택)
                          </span>
                          <input
                            type="text"
                            value={activeScene.endingCouponCode || ''}
                            onChange={(e) =>
                              handleUpdateStoryScene({ endingCouponCode: e.target.value })
                            }
                            placeholder="쿠폰/비밀 코드 (예: ENTEROOM10)"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-amber-200 focus:border-emerald-400 focus:outline-none"
                          />
                          <input
                            type="text"
                            value={activeScene.endingCtaLabel || ''}
                            onChange={(e) =>
                              handleUpdateStoryScene({ endingCtaLabel: e.target.value })
                            }
                            placeholder="버튼 문구 (예: 🎁 할인 쿠폰 받으러 가기)"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:border-emerald-400 focus:outline-none"
                          />
                          <input
                            type="url"
                            value={activeScene.endingCtaUrl || ''}
                            onChange={(e) =>
                              handleUpdateStoryScene({ endingCtaUrl: e.target.value })
                            }
                            placeholder="이동할 링크 URL (https://...)"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-sky-300 focus:border-emerald-400 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })() : selectedPin ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    선택된 핀 속성
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    X: {selectedPin.x}% · Y: {selectedPin.y}%
                  </span>
                </div>

                {/* Pin Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    이름
                  </label>
                  <input
                    type="text"
                    value={selectedPin.name}
                    onChange={(e) =>
                      handleUpdateSelectedPin({ name: e.target.value })
                    }
                    placeholder="핀 이름을 입력하세요"
                    className="w-full bg-slate-950 border border-slate-700/80 focus:border-sky-500 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none"
                  />
                </div>

                {/* Pin Type Select */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    종류
                  </label>
                  <select
                    value={selectedPin.type}
                    onChange={(e) => {
                      const nextType = e.target.value as PinType;
                      const fallbackTarget =
                        scenes.find((s) => s.id !== activeScene.id)?.id ||
                        activeScene.id;
                      handleUpdateSelectedPin({
                        type: nextType,
                        targetSceneId:
                          nextType === 'move' && !selectedPin.targetSceneId
                            ? fallbackTarget
                            : selectedPin.targetSceneId,
                      });
                    }}
                    className="w-full bg-slate-950 border border-slate-700/80 focus:border-sky-500 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none"
                  >
                    <option value="clue">🔍 단서 (텍스트 + 확대 이미지)</option>
                    <option value="lock">🔒 자물쇠 (비밀번호 퀴즈)</option>
                    <option value="move">🚪 이동 (다른 씬으로 이동)</option>
                  </select>
                </div>

                {/* Pin Description */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    상세 설명
                  </label>
                  <textarea
                    rows={3}
                    value={selectedPin.description}
                    onChange={(e) =>
                      handleUpdateSelectedPin({ description: e.target.value })
                    }
                    placeholder="핀 클릭 시 플레이어에게 보여줄 설명을 입력하세요."
                    className="w-full bg-slate-950 border border-slate-700/80 focus:border-sky-500 rounded-lg p-3 text-sm text-slate-100 focus:outline-none resize-none leading-relaxed"
                  />
                </div>

                {/* 1. CLUE PIN SPECIFIC */}
                {selectedPin.type === 'clue' && (
                  <div className="p-3.5 rounded-xl bg-sky-950/20 border border-sky-500/30 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-sky-300">
                        🔍 단서 확대 팝업 이미지
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => clueFileInputRef.current?.click()}
                          className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-semibold transition-colors"
                        >
                          + 파일 업로드
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMediaTab('clue');
                            setShowCluePickerHighlight(true);
                            triggerToast(
                              '하단 미디어 라이브러리의 [단서 이미지] 탭에서 이미지를 선택하세요.'
                            );
                          }}
                          className="px-2.5 py-1 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-[11px] transition-colors"
                        >
                          하단 에셋 선택
                        </button>
                      </div>
                    </div>

                    {selectedPin.popupImageUrl ? (
                      <div className="relative rounded-lg overflow-hidden border border-slate-700 bg-slate-950 h-36">
                        <img
                          src={selectedPin.popupImageUrl}
                          alt="단서 팝업 미리보기"
                          className="w-full h-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateSelectedPin({ popupImageUrl: '' })
                          }
                          className="absolute top-2 right-2 px-2 py-0.5 rounded bg-slate-900/90 hover:bg-rose-600 text-[11px] text-slate-200 border border-slate-700 transition-colors"
                        >
                          제거
                        </button>
                      </div>
                    ) : (
                      <div className="h-24 rounded-lg border border-dashed border-slate-700 flex items-center justify-center text-xs text-slate-500">
                        등록된 확대 팝업 이미지가 없습니다.
                      </div>
                    )}
                  </div>
                )}

                {/* 2. LOCK PIN SPECIFIC */}
                {selectedPin.type === 'lock' && (
                  <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/30 space-y-3">
                    <span className="block text-xs font-bold text-amber-300">
                      🔒 자물쇠 퀴즈 & 비밀번호 설정
                    </span>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">
                        퀴즈 문제 (플레이어에게 표시될 질문)
                      </label>
                      <input
                        type="text"
                        value={selectedPin.quizQuestion || ''}
                        onChange={(e) =>
                          handleUpdateSelectedPin({
                            quizQuestion: e.target.value,
                          })
                        }
                        placeholder="퀴즈 문제를 입력하세요"
                        className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">
                        정답 비밀번호 (텍스트/숫자)
                      </label>
                      <input
                        type="text"
                        value={selectedPin.quizAnswer || ''}
                        onChange={(e) =>
                          handleUpdateSelectedPin({
                            quizAnswer: e.target.value,
                          })
                        }
                        placeholder="정답 비밀번호 입력"
                        className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-lg px-3 py-2 text-xs font-mono text-amber-300 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-amber-300/90 mb-1">
                        💡 문제 힌트 (선택)
                      </label>
                      <input
                        type="text"
                        value={selectedPin.hint || ''}
                        onChange={(e) =>
                          handleUpdateSelectedPin({
                            hint: e.target.value,
                          })
                        }
                        placeholder="플레이어가 막혔을 때 볼 수 있는 힌트"
                        className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">
                        잠금 해제 시 출력 메시지
                      </label>
                      <input
                        type="text"
                        value={selectedPin.unlockMessage || ''}
                        onChange={(e) =>
                          handleUpdateSelectedPin({
                            unlockMessage: e.target.value,
                          })
                        }
                        placeholder="잠금 해제 성공 메시지 입력"
                        className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none"
                      />
                    </div>

                    {!selectedPin.isEnding && (
                      <div>
                        <label className="block text-xs text-emerald-300/90 mb-1">
                          🚪 잠금 해제 시 자동 이동할 씬 (선택)
                        </label>
                        <select
                          value={selectedPin.targetSceneId || ''}
                          onChange={(e) =>
                            handleUpdateSelectedPin({
                              targetSceneId: e.target.value || undefined,
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none"
                        >
                          <option value="">이동 안 함 (메시지만 표시)</option>
                          {scenes
                            .filter((s) => s.id !== activeScene.id)
                            .map((s) => (
                              <option key={s.id} value={s.id}>
                                🚪 {s.title}
                              </option>
                            ))}
                        </select>
                        <p className="mt-1 text-[11px] text-slate-400">
                          선택하면 비밀번호를 맞췄을 때 해당 씬으로 자동 이동합니다. (열린 뒤 다시 누르면 바로 이동)
                        </p>
                      </div>
                    )}

                    <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-950/80 border border-amber-500/30 hover:border-amber-400/60 cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedPin.isEnding)}
                        onChange={(e) =>
                          handleUpdateSelectedPin({
                            isEnding: e.target.checked,
                            ...(e.target.checked ? { targetSceneId: undefined } : {}),
                          })
                        }
                        className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 text-amber-500 focus:ring-amber-400"
                      />
                      <div className="space-y-0.5">
                        <span className="block text-xs font-semibold text-amber-200">
                          🏆 이 자물쇠를 풀면 탈출 성공 (엔딩)
                        </span>
                        <span className="block text-[11px] text-slate-400">
                          정답 입력 시 탈출 축하 화면과 클리어 시간이 표시됩니다.
                        </span>
                      </div>
                    </label>

                    {selectedPin.isEnding && (
                      <div className="p-3 rounded-lg bg-emerald-950/25 border border-emerald-500/30 space-y-2">
                        <span className="block text-[11px] font-bold text-emerald-300">
                          🎁 엔딩 보상 & 외부 링크 CTA (선택)
                        </span>
                        <input
                          type="text"
                          value={selectedPin.endingCouponCode || ''}
                          onChange={(e) =>
                            handleUpdateSelectedPin({ endingCouponCode: e.target.value })
                          }
                          placeholder="쿠폰/비밀 코드 (예: ENTEROOM10)"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-amber-200 focus:border-emerald-400 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={selectedPin.endingCtaLabel || ''}
                          onChange={(e) =>
                            handleUpdateSelectedPin({ endingCtaLabel: e.target.value })
                          }
                          placeholder="버튼 문구 (예: 🎁 쿠폰 쓰러 가기 / 비밀 편지 보기)"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:border-emerald-400 focus:outline-none"
                        />
                        <input
                          type="url"
                          value={selectedPin.endingCtaUrl || ''}
                          onChange={(e) =>
                            handleUpdateSelectedPin({ endingCtaUrl: e.target.value })
                          }
                          placeholder="이동할 링크 URL (https://...)"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-sky-300 focus:border-emerald-400 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* 3. MOVE PIN SPECIFIC */}
                {selectedPin.type === 'move' && (
                  <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-3">
                    <span className="block text-xs font-bold text-emerald-300">
                      🚪 이동 핀 도착 씬 설정
                    </span>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1.5">
                        도착할 씬 선택
                      </label>
                      <select
                        value={selectedPin.targetSceneId || ''}
                        onChange={(e) =>
                          handleUpdateSelectedPin({
                            targetSceneId: e.target.value,
                          })
                        }
                        className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none"
                      >
                        <option value="" disabled>
                          이동할 씬을 선택하세요
                        </option>
                        {scenes.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title} {s.id === activeScene.id ? '(현재 씬)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedPin.targetSceneId && (
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedPin.targetSceneId) {
                            const nextScene = scenes.find(
                              (s) => s.id === selectedPin.targetSceneId
                            );
                            if (nextScene) {
                              setActiveSceneId(nextScene.id);
                              setSelectedPinId(nextScene.pins[0]?.id || null);
                              triggerToast(
                                `'${nextScene.title}' 씬으로 에디터 화면을 전환했습니다.`
                              );
                            }
                          }
                        }}
                        className="w-full py-1.5 px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold transition-colors"
                      >
                        해당 도착 씬 바로 열기 →
                      </button>
                    )}
                  </div>
                )}

                {/* 4. PIN SOUND EFFECT (SFX) SECTION */}
                <div className="p-3.5 rounded-xl bg-indigo-950/25 border border-indigo-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-300">
                      🔊 핀 효과음 (SFX) 설정
                    </span>
                    <button
                      type="button"
                      onClick={() => pinSfxFileInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-md bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 text-indigo-300 text-[11px] font-semibold transition-colors"
                    >
                      + 효과음 파일 업로드
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      효과음 선택 / 변경
                    </label>
                    <select
                      value={selectedPin.soundUrl || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!val) {
                          handleUpdateSelectedPin({
                            soundUrl: '',
                            soundTitle: '',
                          });
                          return;
                        }
                        const preset = DEFAULT_SFX_PRESETS.find((p) => p.url === val);
                        if (preset) {
                          handleUpdateSelectedPin({
                            soundUrl: preset.url,
                            soundTitle: preset.title,
                          });
                          playAudioSource(preset.url, false);
                          return;
                        }
                        const found = sfxAssets.find((a) => a.url === val);
                        if (found) {
                          handleUpdateSelectedPin({
                            soundUrl: found.url,
                            soundTitle: found.title,
                          });
                          playAudioSource(found.url, false);
                        }
                      }}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-400 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none"
                    >
                      <option value="">효과음 없음</option>
                      {DEFAULT_SFX_PRESETS.map((preset) => (
                        <option key={preset.url} value={preset.url}>
                          {preset.title}
                        </option>
                      ))}
                      {sfxAssets.map((sfx) => (
                        <option key={sfx.id} value={sfx.url}>
                          🎵 {sfx.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedPin.soundUrl ? (
                    <div className="flex items-center justify-between gap-2 bg-slate-950/90 px-3 py-2 rounded-lg border border-slate-800">
                      <span className="text-xs text-indigo-200 truncate">
                        🎵 {selectedPin.soundTitle || '설정된 효과음'}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            playAudioSource(selectedPin.soundUrl, false)
                          }
                          className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold"
                        >
                          ▶ 효과음 확인
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateSelectedPin({
                              soundUrl: '',
                              soundTitle: '',
                            })
                          }
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white text-[11px]"
                        >
                          제거
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      등록된 효과음이 없습니다. 위 목록에서 선택하거나 오디오
                      파일을 업로드하세요.
                    </p>
                  )}
                </div>

                {/* Delete Pin Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleDeleteSelectedPin}
                    className="w-full py-2.5 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white font-semibold text-sm transition-colors shadow-md shadow-rose-600/20"
                  >
                    핀 삭제 (Delete)
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-slate-950/50 border border-dashed border-slate-800 text-center space-y-2">
                <div className="text-2xl">📌</div>
                <p className="text-xs font-medium text-slate-300">
                  현재 선택된 핀이 없습니다.
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  위쪽의 [🔍 단서], [🔒 자물쇠], [🚪 이동] 버튼을 눌러 캔버스에
                  새 핀을 추가해보세요.
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* ====================================================================
          CUSTOM RIGHT-CLICK CONTEXT MENU (For Left Scene Panel)
      ==================================================================== */}
      {contextMenu.visible && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-50 w-44 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl py-1.5 text-xs text-slate-200"
        >
          <button
            type="button"
            onClick={() => {
              handleAddScene('explore');
              setContextMenu({ visible: false, x: 0, y: 0 });
            }}
            className="w-full px-3.5 py-2 text-left hover:bg-slate-800 flex items-center gap-2"
          >
            <span className="text-sky-400 font-bold">+</span>
            <span>새 씬 추가</span>
          </button>
          {contextMenu.targetSceneId && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (contextMenu.targetSceneId) {
                    handleDuplicateScene(contextMenu.targetSceneId);
                  }
                  setContextMenu({ visible: false, x: 0, y: 0 });
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-slate-800 flex items-center gap-2"
              >
                <span>📄</span>
                <span>이 씬 복제</span>
              </button>
              <div className="my-1 border-t border-slate-800" />
              <button
                type="button"
                onClick={() => {
                  if (contextMenu.targetSceneId) {
                    handleDeleteScene(contextMenu.targetSceneId);
                  }
                  setContextMenu({ visible: false, x: 0, y: 0 });
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-rose-500/20 text-rose-400 flex items-center gap-2"
              >
                <span>🗑️</span>
                <span>이 씬 삭제</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* ====================================================================
          INTERACTIVE TEST PLAY MODAL ([▶ 테스트 플레이] — Invisible Clickable Pins!)
      ==================================================================== */}
      {isTestPlayOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
          <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh] sm:max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-4 sm:px-5 py-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[11px] sm:text-xs font-bold shrink-0">
                  ▶ TEST PLAY
                </span>
                <h3 className="text-xs sm:text-sm font-bold text-slate-100 truncate">
                  {roomTitle} — {currentPlayScene.title}
                </h3>
                {currentPlayScene.bgmTitle && (
                  <span className="hidden sm:inline-block text-[11px] text-indigo-300 bg-indigo-950/80 border border-indigo-700/50 px-2 py-0.5 rounded-full truncate max-w-[140px]">
                    🎵 {currentPlayScene.bgmTitle}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {(currentPlayScene.sceneType || 'explore') === 'explore' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPlaySceneHintOpen && currentPlayScene.hint?.trim()) {
                        handleRevealHint(`scene:${currentPlayScene.id}`);
                      }
                      setIsPlaySceneHintOpen((v) => !v);
                    }}
                    className="px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-semibold transition-colors"
                  >
                    💡 힌트
                  </button>
                )}
                {hasAnyExploreScene ? (
                  <span className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-xs font-mono text-amber-300">
                    {(currentPlayScene.sceneType || 'explore') === 'story' && !isEscaped
                      ? `⏸ ${formatPlayTime(elapsedSeconds)}`
                      : `⏱ ${formatPlayTime(isEscaped ? clearSeconds : elapsedSeconds)}`}
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-md bg-fuchsia-950/70 border border-fuchsia-500/40 text-xs font-semibold text-fuchsia-300">
                    📖 스토리 모드
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setIsTestPlayOpen(false)}
                  className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  테스트 종료 ✕
                </button>
              </div>
            </div>

            {isPlaySceneHintOpen && (
              <div className="px-4 sm:px-5 py-2.5 bg-amber-950/40 border-b border-amber-500/30 flex items-center justify-between gap-3 text-xs text-amber-200">
                <span>
                  💡 <strong>씬 힌트:</strong>{' '}
                  {currentPlayScene.hint?.trim()
                    ? currentPlayScene.hint
                    : '이 씬에는 등록된 힌트가 없습니다. 의심스러운 곳을 꼼꼼히 눌러보세요!'}
                </span>
                <button
                  type="button"
                  onClick={() => setIsPlaySceneHintOpen(false)}
                  className="text-amber-300/80 hover:text-amber-100 shrink-0"
                >
                  닫기
                </button>
              </div>
            )}

            {/* Modal Content: Story Scene Layout vs Explore Scene Layout */}
            {(currentPlayScene.sceneType || 'explore') === 'story' ? (() => {
              const dlgs = currentPlayScene.dialogues || [];
              const safeIdx = Math.min(playDialogueIndex, Math.max(0, dlgs.length - 1));
              const curDlg = dlgs[safeIdx];
              const isLast = safeIdx >= dlgs.length - 1;
              const resolved = resolveOverlayAtDialogueIndex(dlgs, safeIdx);
              const endType = currentPlayScene.storyEndType || 'next';

              const handleAdvanceDialogue = () => {
                if (safeIdx < dlgs.length - 1) {
                  const nextIdx = safeIdx + 1;
                  setPlayDialogueIndex(nextIdx);
                  const nextSfx = dlgs[nextIdx]?.soundUrl;
                  if (nextSfx) playAudioSource(nextSfx, false);
                }
              };

              const handleTriggerStoryEnding = () => {
                playAudioSource('/audio/sfx/sfx-clear.mp3', false);
                setClearSeconds(elapsedSeconds);
                setPlayEndingInfo({
                  emoji: currentPlayScene.endingEmoji || '🎉',
                  title: currentPlayScene.endingTitle || currentPlayScene.title || '이야기 완료!',
                  message:
                    currentPlayScene.endingMessage ||
                    curDlg?.text ||
                    '플레이해 주셔서 감사합니다!',
                  isStoryEnding: true,
                  imageUrl: resolved?.url || currentPlayScene.backgroundUrl || undefined,
                  couponCode: currentPlayScene.endingCouponCode?.trim() || undefined,
                  ctaLabel: currentPlayScene.endingCtaLabel?.trim() || undefined,
                  ctaUrl: currentPlayScene.endingCtaUrl?.trim() || undefined,
                });
                setCopiedEndingCoupon(false);
                setIsEscaped(true);
              };

              const isWhite = (currentPlayScene.dialogueTheme || 'white') === 'white';
              return (
                <div className="flex-1 min-h-0 flex items-center justify-center bg-slate-950 p-4 sm:p-6 overflow-y-auto">
                  <div className="relative w-fit max-w-full flex flex-col">
                    {/* Visual Stage (Background + Resolved Overlay) */}
                    <div
                      className={`relative rounded-2xl overflow-hidden border-2 border-slate-800 shadow-2xl bg-slate-900 flex items-center justify-center ${
                        currentPlayScene.backgroundUrl
                          ? 'w-fit max-w-full'
                          : 'w-full min-w-[300px] sm:min-w-[680px] aspect-[16/9]'
                      }`}
                    >
                      {currentPlayScene.backgroundUrl ? (
                        <img
                          src={currentPlayScene.backgroundUrl}
                          alt={currentPlayScene.title}
                          className="block max-w-full max-h-[68vh] w-auto h-auto select-none pointer-events-none"
                          draggable={false}
                        />
                      ) : (
                        <span className="text-xs text-slate-500">
                          배경 이미지가 없는 스토리 씬입니다.
                        </span>
                      )}
                      {resolved &&
                        (resolved.style === 'card' ? (
                          <img
                            src={resolved.url}
                            alt="오버레이 이미지"
                            className={`pointer-events-none select-none absolute ${getOverlayVerticalClass(
                              resolved.position,
                              resolved.style
                            )} ${getOverlayPositionClass(
                              resolved.position
                            )} ${getOverlaySizeClass(
                              resolved.size,
                              resolved.style
                            )} w-auto max-w-[75%] object-contain rounded-2xl border-2 border-white/25 shadow-2xl bg-slate-950/70`}
                            draggable={false}
                          />
                        ) : (
                          <img
                            src={resolved.url}
                            alt="캐릭터"
                            className={`pointer-events-none select-none absolute ${getOverlayVerticalClass(
                              resolved.position,
                              resolved.style
                            )} ${getOverlayPositionClass(
                              resolved.position
                            )} ${getOverlaySizeClass(
                              resolved.size,
                              resolved.style
                            )} w-auto max-w-[85%] object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.65)]`}
                            draggable={false}
                          />
                        ))}
                    </div>

                    {/* Hybrid Dialogue Box: Overlaid on PC (md:), Separated Below on Mobile */}
                    <div
                      className={`mt-3 md:mt-0 md:absolute md:inset-x-4 md:bottom-4 z-20 rounded-2xl backdrop-blur-md p-4 sm:p-5 space-y-3 shadow-2xl border ${
                        isWhite
                          ? 'bg-white/92 border-slate-300/90 text-slate-900'
                          : 'bg-slate-950/86 border-white/20 text-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        {curDlg?.speaker?.trim() ? (
                          <span
                            className={`px-3 py-0.5 rounded-md text-xs font-bold ${
                              isWhite
                                ? 'bg-slate-900 text-white'
                                : 'bg-fuchsia-500/90 text-white'
                            }`}
                          >
                            {curDlg.speaker}
                          </span>
                        ) : (
                          <span
                            className={`text-xs font-semibold ${
                              isWhite ? 'text-slate-500' : 'text-slate-400'
                            }`}
                          >
                            📖 스토리
                          </span>
                        )}
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[11px] font-mono ${
                              isWhite ? 'text-slate-500' : 'text-slate-400'
                            }`}
                          >
                            {dlgs.length > 0 ? `${safeIdx + 1} / ${dlgs.length}` : ''}
                          </span>
                          {!isLast && (
                            <button
                              type="button"
                              onClick={() => setPlayDialogueIndex(dlgs.length - 1)}
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                isWhite
                                  ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                              }`}
                            >
                              스킵 ⏭
                            </button>
                          )}
                        </div>
                      </div>

                      <div
                        onClick={!isLast ? handleAdvanceDialogue : undefined}
                        className={`min-h-[54px] ${!isLast ? 'cursor-pointer' : ''}`}
                      >
                        <p
                          className={`text-sm sm:text-base leading-relaxed whitespace-pre-wrap ${
                            isWhite ? 'text-slate-900 font-medium' : 'text-slate-100'
                          }`}
                        >
                          {curDlg?.text || '...'}
                        </p>
                      </div>

                      <div className="pt-0.5">
                        {!isLast ? (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={handleAdvanceDialogue}
                              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                                isWhite
                                  ? 'bg-slate-900 hover:bg-slate-800 text-white'
                                  : 'bg-fuchsia-500 hover:bg-fuchsia-400 text-white'
                              }`}
                            >
                              다음 대사 ▶
                            </button>
                          </div>
                        ) : endType === 'choices' ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {(currentPlayScene.choices || []).map((ch) => (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => {
                                  if (ch.targetSceneId) enterPlayScene(ch.targetSceneId);
                                }}
                                className={`w-full text-left px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                                  isWhite
                                    ? 'bg-slate-100/95 hover:bg-sky-50 border-slate-300 hover:border-sky-500 text-slate-900'
                                    : 'bg-slate-900/90 hover:bg-fuchsia-950/90 border-white/20 hover:border-fuchsia-400 text-slate-100'
                                }`}
                              >
                                {ch.label || '선택하기'}
                              </button>
                            ))}
                          </div>
                        ) : endType === 'ending' ? (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={handleTriggerStoryEnding}
                              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-extrabold transition-colors"
                            >
                              {currentPlayScene.endingEmoji || '✨'} 엔딩 확인하기
                            </button>
                          </div>
                        ) : (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                if (currentPlayScene.nextSceneId) {
                                  enterPlayScene(currentPlayScene.nextSceneId);
                                }
                              }}
                              className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs sm:text-sm font-bold transition-colors"
                            >
                              {currentPlayScene.nextButtonLabel?.trim() || '다음으로 ▶'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })() : (
            <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
              {/* Left: Interactive Playable Scene */}
              <div className="w-full md:flex-1 bg-slate-950 p-4 sm:p-6 flex items-center justify-center shrink-0 md:shrink md:overflow-hidden">
                <div
                  className={`relative rounded-xl overflow-hidden border-2 border-slate-800 shadow-2xl bg-slate-900 flex items-center justify-center ${
                    currentPlayScene.backgroundUrl
                      ? 'w-fit max-w-full'
                      : 'w-full max-w-[480px] aspect-[4/3]'
                  }`}
                >
                  {currentPlayScene.backgroundUrl ? (
                    <img
                      src={currentPlayScene.backgroundUrl}
                      alt={currentPlayScene.title}
                      className="block max-w-full max-h-[65vh] w-auto h-auto select-none pointer-events-none"
                      draggable={false}
                    />
                  ) : (
                    <span className="text-xs text-slate-500">
                      배경 이미지가 설정되지 않은 씬입니다.
                    </span>
                  )}

                  {currentPlayScene.pins.map((pin) => (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => handlePlayPinClick(pin)}
                      aria-label={pin.name}
                      style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-transparent border-0 opacity-0 cursor-pointer focus:outline-none"
                    />
                  ))}
                </div>
              </div>

              {/* Right: Active Pin Interaction Dialog */}
              <div className="w-full md:w-80 bg-slate-900 border-t md:border-t-0 md:border-l border-slate-800 p-4 sm:p-5 flex flex-col justify-between md:overflow-y-auto shrink-0">
                {playActivePin ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">
                        {getPinIcon(playActivePin.type)}
                      </span>
                      <h4 className="text-base font-bold text-slate-100">
                        {playActivePin.name}
                      </h4>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/80 p-3 rounded-lg border border-slate-800">
                      {playActivePin.description || '설명이 입력되지 않았습니다.'}
                    </p>

                    {playActivePin.type === 'clue' &&
                      playActivePin.popupImageUrl && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-semibold text-sky-400">
                            확대된 단서 이미지
                          </span>
                          <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-950 p-2">
                            <img
                              src={playActivePin.popupImageUrl}
                              alt={playActivePin.name}
                              className="w-full h-48 object-contain rounded"
                            />
                          </div>
                        </div>
                      )}

                    {playActivePin.type === 'lock' && (
                      <form
                        onSubmit={handleCheckLockAnswer}
                        className="space-y-3 bg-slate-950/90 p-3.5 rounded-xl border border-amber-500/30"
                      >
                        <div className="text-xs font-semibold text-amber-300">
                          Q. {playActivePin.quizQuestion || '비밀번호를 입력하세요.'}
                        </div>
                        <input
                          type="text"
                          value={playPasswordInput}
                          onChange={(e) => setPlayPasswordInput(e.target.value)}
                          placeholder="비밀번호 입력..."
                          className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-lg px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors"
                        >
                          잠금 해제 시도
                        </button>
                        {playActivePin.hint?.trim() && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                if (!isPlayLockHintOpen) {
                                  handleRevealHint(`lock:${playActivePin.id}`);
                                }
                                setIsPlayLockHintOpen((v) => !v);
                              }}
                              className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-2"
                            >
                              {isPlayLockHintOpen ? '💡 힌트 숨기기' : '💡 이 문제 힌트 보기'}
                            </button>
                            {isPlayLockHintOpen && (
                              <p className="mt-1.5 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
                                {playActivePin.hint}
                              </p>
                            )}
                          </div>
                        )}
                        {playFeedback && (
                          <div
                            className={`p-2.5 rounded-lg text-xs font-medium ${
                              playFeedback.type === 'success'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            }`}
                          >
                            {playFeedback.message}
                          </div>
                        )}
                      </form>
                    )}
                  </div>
                ) : (
                  <div className="my-auto text-center space-y-2 py-8">
                    <div className="text-3xl">🕵️‍♂️</div>
                    <p className="text-xs font-semibold text-slate-200">
                      배경 속에서 의심스러운 곳을 클릭해 조사하세요!
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      실제 게임 환경과 동일하게 단서·자물쇠·이동 핀 아이콘이 화면에
                      표시되지 않으며, 해당 위치를 클릭하면 작동합니다.
                    </p>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                  <span>숨겨진 상호작용 지점: {currentPlayScene.pins.length}곳</span>
                  <span>해제한 자물쇠: {unlockedPinIds.length}개</span>
                </div>
              </div>
            </div>
            )}

            {/* Escape Success / Story Ending Overlay */}
            {isEscaped && (
              <div className="absolute inset-0 z-30 bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-6 overflow-y-auto">
                <div className="w-full max-w-md bg-slate-900 border border-amber-500/40 rounded-2xl shadow-2xl p-6 sm:p-8 text-center space-y-5 my-auto">
                  {playEndingInfo?.isStoryEnding && playEndingInfo?.imageUrl ? (
                    <div className="relative mx-auto w-full max-w-[240px] rounded-2xl overflow-hidden border-2 border-amber-400/50 shadow-xl bg-slate-950">
                      <img
                        src={playEndingInfo.imageUrl}
                        alt={playEndingInfo.title}
                        className="w-full max-h-60 object-contain select-none"
                        draggable={false}
                      />
                      <span className="absolute top-2 right-2 w-8 h-8 rounded-full bg-slate-950/80 border border-amber-400/50 flex items-center justify-center text-base">
                        {playEndingInfo.emoji || '✨'}
                      </span>
                    </div>
                  ) : (
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-4xl shadow-inner">
                      {playEndingInfo?.emoji || '🎉'}
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold tracking-wider uppercase">
                      {playEndingInfo?.isStoryEnding ? 'STORY ENDING' : 'ESCAPE CLEAR'}
                    </span>
                    <h3 className="text-2xl font-extrabold text-white">
                      {playEndingInfo?.title || '탈출 성공!'}
                    </h3>
                    <p className="text-sm font-medium text-slate-300">
                      {roomTitle}
                    </p>
                  </div>

                  {(playEndingInfo?.message || playActivePin?.unlockMessage) && (
                    <p className="text-xs text-slate-200 leading-relaxed bg-slate-950/80 border border-slate-800 rounded-xl p-4 whitespace-pre-wrap text-left">
                      {playEndingInfo?.message || playActivePin?.unlockMessage}
                    </p>
                  )}

                  {hasAnyExploreScene && !playEndingInfo?.isStoryEnding && (
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3">
                      <span className="block text-[11px] text-slate-400 mb-1">
                        클리어 시간
                      </span>
                      <span className="text-sm font-bold font-mono text-amber-300">
                        {formatPlayTime(clearSeconds)}
                      </span>
                    </div>
                    <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3">
                      <span className="block text-[11px] text-slate-400 mb-1">
                        해제 자물쇠
                      </span>
                      <span className="text-sm font-bold font-mono text-emerald-300">
                        {unlockedPinIds.length}개
                      </span>
                    </div>
                    <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3">
                      <span className="block text-[11px] text-slate-400 mb-1">
                        힌트 사용
                      </span>
                      <span className="text-sm font-bold font-mono text-sky-300">
                        {hintUsedCount === 0 ? '노힌트!' : `${hintUsedCount}회`}
                      </span>
                    </div>
                  </div>
                  )}

                  {playEndingInfo?.couponCode && (
                    <div className="rounded-xl bg-amber-500/10 border border-dashed border-amber-400/60 p-3 flex items-center justify-between gap-2">
                      <div className="text-left min-w-0">
                        <span className="block text-[10px] font-bold text-amber-300">
                          🎁 보상 쿠폰 / 비밀 코드
                        </span>
                        <span className="block text-sm font-extrabold font-mono text-white truncate">
                          {playEndingInfo.couponCode}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(playEndingInfo.couponCode || '').catch(() => {});
                          setCopiedEndingCoupon(true);
                          setTimeout(() => setCopiedEndingCoupon(false), 2000);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold shrink-0 transition-colors"
                      >
                        {copiedEndingCoupon ? '✅ 복사됨' : '코드 복사'}
                      </button>
                    </div>
                  )}

                  {playEndingInfo?.ctaUrl && (
                    <a
                      href={
                        /^https?:\/\//i.test(playEndingInfo.ctaUrl)
                          ? playEndingInfo.ctaUrl
                          : `https://${playEndingInfo.ctaUrl}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition-colors shadow-lg"
                    >
                      {playEndingInfo.ctaLabel || '🎁 보상 / 이벤트 페이지 열기 →'}
                    </a>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleStartTestPlay}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors"
                    >
                      다시 플레이
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsTestPlayOpen(false)}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-sm transition-colors"
                    >
                      에디터로 돌아가기
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          STARTER TEMPLATE PICKER MODAL
      ==================================================================== */}
      {isTemplateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>📋</span>
                <span>초보자용 방탈출 뼈대 불러오기</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsTemplateModalOpen(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              씬 이동, 자물쇠 엔딩, 효과음, 힌트까지 미리 연결된 기본 뼈대입니다.
              불러온 뒤 <strong>각 씬의 배경 이미지와 자물쇠 정답만</strong> 내 것으로 바꿔보세요!
            </p>
            <div className="space-y-2.5">
              {STARTER_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleApplyTemplate(tpl)}
                  className="w-full text-left p-4 rounded-xl bg-slate-950/80 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-400/50 transition-all space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{tpl.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[11px] font-semibold">
                      {tpl.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{tpl.summary}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          PRE-DEPLOY FORM MODAL (Title + Description before Publishing)
      ==================================================================== */}
      {isPublishFormOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <span>{editingGameId ? '💾' : '🚀'}</span>
                <span>{editingGameId ? '방탈출 수정 저장' : '방탈출 배포 설정'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsPublishFormOpen(false)}
                disabled={isDeploying}
                className="text-slate-400 hover:text-slate-200 text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  게임 제목
                </label>
                <input
                  type="text"
                  value={roomTitle}
                  onChange={(e) => setRoomTitle(e.target.value)}
                  placeholder="방탈출 제목을 입력하세요"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  장르 선택
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(['추리·미스터리', '공포·스릴러', '유머·일상', '판타지·SF', '기타'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setRoomGenre(g)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        roomGenre === g
                          ? 'bg-indigo-600 text-white border-indigo-400'
                          : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  난이도
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { value: '쉬움', label: '★☆☆ 쉬움' },
                    { value: '보통', label: '★★☆ 보통' },
                    { value: '어려움', label: '★★★ 어려움' },
                  ] as const).map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setRoomDifficulty(d.value)}
                      className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                        roomDifficulty === d.value
                          ? 'bg-amber-500 text-slate-950 border-amber-300 font-bold'
                          : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  게임 소개글 (선택)
                </label>
                <textarea
                  rows={3}
                  value={roomDescription}
                  onChange={(e) => setRoomDescription(e.target.value)}
                  placeholder="플레이어에게 보여줄 줄거리, 예상 소요 시간, 제작자 한마디를 남겨보세요."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-400 rounded-lg p-3 text-sm text-slate-100 focus:outline-none resize-none leading-relaxed"
                />
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!isPublicGame}
                  onChange={(e) => setIsPublicGame(!e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-500"
                />
                <div className="space-y-0.5">
                  <span className="block text-xs font-semibold text-slate-200">
                    🔒 링크 있는 사람만 플레이 (메인 화면 비공개)
                  </span>
                  <span className="block text-[11px] text-slate-400">
                    친구·커플·팬덤 전용 방탈출을 만들 때 체크하세요. 링크를 공유한 사람만 입장할 수 있습니다.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-950/20 border border-rose-500/30 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreedToPolicy}
                  onChange={(e) => setAgreedToPolicy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 text-rose-500"
                />
                <span className="text-[11px] text-slate-300 leading-relaxed">
                  <strong className="text-rose-300">[필수]</strong> 타인의 저작권을 침해하거나 음란물·혐오·불법 콘텐츠가 포함되지 않았음을 확인하며, 위반 시 사전 통보 없이 삭제될 수 있음에 동의합니다.
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsPublishFormOpen(false)}
                disabled={isDeploying}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleDeployProject}
                disabled={isDeploying || !agreedToPolicy}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeploying
                  ? editingGameId
                    ? '저장 중...'
                    : '배포 중...'
                  : editingGameId
                  ? '수정 내용 저장하기'
                  : '지금 배포하기 🚀'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          DEPLOY COMPLETE MODAL ([▶ 플레이해보기] / [🔗 주소 복사] / [🏠 홈으로])
      ==================================================================== */}
      {isDeployModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <span>🚀</span>
                <span>방탈출 배포 완료!</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsDeployModalOpen(false)}
                title="닫고 에디터에 머무르기"
                className="text-slate-400 hover:text-slate-200 text-sm"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong>‘{roomTitle}’</strong> (총 {scenes.length}개 씬,{' '}
              {scenes.reduce((acc, s) => acc + s.pins.length, 0)}개 숨김 핀)이
              성공적으로 반영되었습니다. 아래 링크를 친구나 커뮤니티에 바로 공유해 보세요!
            </p>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono text-sky-400 break-all select-text text-center">
              {deployedUrl}
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2">
              <a
                href={deployedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2 px-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold text-center transition-colors"
              >
                ▶ 플레이해보기
              </a>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(deployedUrl);
                  } catch {
                    const ta = document.createElement('textarea');
                    ta.value = deployedUrl;
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    document.body.removeChild(ta);
                  }
                  triggerToast('공유 링크가 클립보드에 복사되었습니다.');
                }}
                className="py-2 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
              >
                🔗 주소 복사
              </button>
              <a
                href="/"
                className="py-2 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold text-center transition-colors"
              >
                🏠 홈으로
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          EMAIL LOGIN / SIGNUP MODAL (Work stays preserved on canvas!)
      ==================================================================== */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-100">
                {authMode === 'login' ? '🔐 로그인' : '✨ 회원가입'}
              </h3>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 text-sm"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-400">
              방탈출을 배포하거나 내 게임을 관리하려면 로그인이 필요합니다.
              현재 작업 중인 내용은 유지됩니다.
            </p>
            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authMode === 'signup' && (
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    닉네임
                  </label>
                  <input
                    type="text"
                    value={authNickname}
                    onChange={(e) => setAuthNickname(e.target.value)}
                    placeholder="제작자 닉네임"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-sky-500 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  이메일
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-sky-500 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  비밀번호 (6자 이상)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="비밀번호 입력"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-sky-500 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none"
                />
              </div>
              {authError && (
                <p className="text-xs text-rose-400 bg-rose-950/40 border border-rose-500/30 rounded-lg p-2.5">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors disabled:opacity-60"
              >
                {authLoading
                  ? '처리 중...'
                  : authMode === 'login'
                  ? '로그인하기'
                  : '회원가입하기'}
              </button>
            </form>
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setAuthMode((m) => (m === 'login' ? 'signup' : 'login'));
                }}
                className="text-xs text-slate-400 hover:text-sky-300 underline"
              >
                {authMode === 'login'
                  ? '계정이 없으신가요? 회원가입'
                  : '이미 계정이 있으신가요? 로그인'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MOBILE EDITOR NOTICE POPUP (Shown only on screens smaller than md)
      ==================================================================== */}
      {!dismissedMobileNotice && (
        <div className="md:hidden fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-5">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-500/15 border border-indigo-400/40 flex items-center justify-center text-3xl">
              💻
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-bold text-white">
                PC 환경에서 제작해 주세요
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                모바일 환경에서는 아직 원활하게 방탈출을 제작하기 어렵습니다.
                PC나 태블릿 환경에서 제작해 주세요!
                <br />
                모바일 전용 제작 기능도 추후 업데이트할 예정입니다.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <a
                href="/"
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors"
              >
                🏠 홈으로 돌아가기 (게임 플레이)
              </a>
              <button
                type="button"
                onClick={() => setDismissedMobileNotice(true)}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold transition-colors"
              >
                그래도 에디터 둘러보기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          FLOATING TOAST NOTIFICATION
      ==================================================================== */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900/95 border border-sky-500/50 text-slate-100 px-4 py-2.5 rounded-xl shadow-2xl text-xs font-medium flex items-center gap-2 animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-sky-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
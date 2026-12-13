import type {
  BackgroundAsset,
  BgmPreset,
  EditorState,
  PropAsset,
  Scene,
  SfxPreset,
} from "@/types/editor";

export const BACKGROUND_ASSETS: BackgroundAsset[] = [
  {
    id: "bg-dark-room",
    label: "어두운 방",
    gradient: "from-slate-950 via-gray-900 to-black",
    emoji: "🌑",
  },
  {
    id: "bg-library",
    label: "서재",
    gradient: "from-amber-950 via-stone-800 to-amber-900",
    emoji: "📚",
  },
  {
    id: "bg-secret-passage",
    label: "비밀 통로",
    gradient: "from-indigo-950 via-purple-900 to-slate-950",
    emoji: "🚪",
  },
  {
    id: "bg-mansion-lobby",
    label: "저택 로비",
    gradient: "from-violet-950 via-purple-900 to-indigo-950",
    emoji: "🏚️",
  },
  {
    id: "bg-sunrise-gate",
    label: "새벽 대문",
    gradient: "from-orange-400 via-amber-300 to-yellow-200",
    emoji: "🌅",
  },
  {
    id: "bg-basement",
    label: "지하실",
    gradient: "from-zinc-900 via-neutral-900 to-black",
    emoji: "⛓️",
  },
];

export const PROP_ASSETS: PropAsset[] = [
  { id: "prop-key", label: "열쇠", emoji: "🗝️" },
  { id: "prop-lock", label: "자물쇠", emoji: "🔒" },
  { id: "prop-diary", label: "일기장", emoji: "📓" },
  { id: "prop-candle", label: "촛대", emoji: "🕯️" },
  { id: "prop-clock", label: "괘종시계", emoji: "🕰️" },
  { id: "prop-safe", label: "금고", emoji: "🔐" },
];

export const BGM_OPTIONS: { id: BgmPreset; label: string }[] = [
  { id: "horror-mystery", label: "공포/미스터리" },
  { id: "emotional-classic", label: "감성/클래식" },
  { id: "comic-casual", label: "코믹/일상" },
  { id: "none", label: "음악 없음" },
];

export const SFX_OPTIONS: { id: SfxPreset; label: string }[] = [
  { id: "door-open", label: "문 열리는 소리" },
  { id: "lock-click", label: "자물쇠 딸깍" },
  { id: "creak", label: "삐걱거림" },
  { id: "none", label: "없음" },
];

const INITIAL_SCENES: Scene[] = [
  {
    id: "scene-1",
    number: 1,
    title: "잠긴 숲속 저택 로비",
    backgroundId: "bg-mansion-lobby",
    backgroundGradient: "from-violet-950 via-purple-900 to-indigo-950",
    backgroundEmoji: "🏚️",
    dialogue:
      "어두운 저택 로비에 들어섰다. 거대한 괘종시계가 째깍거리며, 어딘가에서 차가운 바람이 불어온다...",
    imagePrompt:
      "어두운 숲속 고풍 저택 로비, 거대한 괘종시계, 촛불, 고딕 분위기, 16:9",
    bgm: "horror-mystery",
    sfx: "creak",
    props: [],
    hotspots: [
      {
        id: "hs-1",
        label: "괘종시계 조사하기",
        x: 72,
        y: 28,
        width: 12,
        height: 18,
        shape: "rect",
        triggerType: "show-dialogue",
        dialogueText: "시계 바늘이 11시 47분을 가리킨다. 숫자 1147가 새겨져 있다.",
      },
    ],
  },
  {
    id: "scene-2",
    number: 2,
    title: "2층 서재",
    backgroundId: "bg-library",
    backgroundGradient: "from-amber-950 via-stone-800 to-amber-900",
    backgroundEmoji: "📚",
    dialogue:
      "먼지 쌓인 서재. 책장 사이로 작은 금고가 보인다. 책상 위 일기장에는 암호 힌트가 적혀 있다.",
    imagePrompt:
      "빈티지 서재, 책장, 나무 책상, 작은 금고, 따뜻한 램프 조명, 16:9",
    bgm: "horror-mystery",
    sfx: "lock-click",
    props: [
      {
        id: "prop-scene2-diary",
        assetId: "prop-diary",
        emoji: "📓",
        label: "일기장",
        x: 35,
        y: 62,
      },
    ],
    hotspots: [
      {
        id: "hs-2",
        label: "비밀 금고 열기",
        x: 58,
        y: 45,
        width: 14,
        height: 16,
        shape: "rect",
        triggerType: "quiz-unlock",
        quizPassword: "1147",
        targetSceneId: "scene-3",
      },
    ],
  },
  {
    id: "scene-3",
    number: 3,
    title: "탈출 성공 / 엔딩",
    backgroundId: "bg-sunrise-gate",
    backgroundGradient: "from-orange-400 via-amber-300 to-yellow-200",
    backgroundEmoji: "🌅",
    dialogue:
      "금고에서 나온 열쇠로 대문을 열었다! 새벽 햇살이 숲을 비추며, 드디어 탈출에 성공했다.",
    imagePrompt:
      "새벽 숲속 대문, 따뜻한 일출, 탈출 성공, 희망적인 분위기, 16:9",
    bgm: "emotional-classic",
    sfx: "door-open",
    props: [],
    hotspots: [],
  },
];

export const INITIAL_EDITOR_STATE: EditorState = {
  gameTitle: "숲속 저택의 비밀",
  scenes: INITIAL_SCENES,
  activeSceneId: "scene-1",
  selectedHotspotId: null,
  lastSavedAt: new Date(),
};

export function createNewScene(number: number): Scene {
  return {
    id: `scene-${Date.now()}`,
    number,
    title: `새 씬 ${number}`,
    backgroundId: "bg-dark-room",
    backgroundGradient: "from-slate-950 via-gray-900 to-black",
    backgroundEmoji: "🌑",
    dialogue: "새로운 씬의 대사를 입력하세요.",
    imagePrompt: "어두운 방, 미스터리 분위기, 16:9",
    bgm: "none",
    sfx: "none",
    hotspots: [],
    props: [],
  };
}

import type { Hotspot } from "@/types/editor";

export function createHotspot(x: number, y: number): Hotspot {
  return {
    id: `hs-${Date.now()}`,
    label: "새 상호작용",
    x,
    y,
    width: 10,
    height: 10,
    shape: "pin",
    triggerType: "show-dialogue",
    dialogueText: "상호작용 시 표시될 대사를 입력하세요.",
  };
}

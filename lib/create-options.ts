import type {
  GameGenre,
  LoadingStatusMessage,
  PuzzleStyleOption,
  SceneCountOption,
  VisualStyleOption,
} from "@/types/create-form";

export const GENRE_OPTIONS: GameGenre[] = [
  "공포/미스터리",
  "로맨스/감성",
  "코믹/일상",
  "SF/판타지",
  "하드보일드 추리",
];

export const VISUAL_STYLE_OPTIONS: VisualStyleOption[] = [
  {
    id: "webtoon",
    label: "웹툰/애니",
    description: "선명한 컬러, 2D 일러스트",
    gradient: "from-pink-500 via-rose-400 to-orange-400",
    emoji: "🎨",
  },
  {
    id: "dark-horror",
    label: "다크/공포",
    description: "어두운 톤, 긴장감 있는 분위기",
    gradient: "from-gray-900 via-red-950 to-black",
    emoji: "🌑",
  },
  {
    id: "pixel-art",
    label: "픽셀 아트",
    description: "레트로 8-bit 감성",
    gradient: "from-emerald-600 via-green-500 to-lime-400",
    emoji: "👾",
  },
  {
    id: "3d-graphic",
    label: "3D 그래픽",
    description: "입체적 렌더링 스타일",
    gradient: "from-blue-600 via-indigo-500 to-violet-500",
    emoji: "🎮",
  },
];

export const SCENE_COUNT_OPTIONS: SceneCountOption[] = [
  {
    id: "short",
    label: "초단편 (3~5씬)",
    description: "빠른 체험형 스토리",
  },
  {
    id: "standard",
    label: "표준 (6~10씬)",
    description: "균형 잡힌 방탈출 길이",
  },
  {
    id: "long",
    label: "장편 (11씬 이상)",
    description: "깊이 있는 서사와 퍼즐",
  },
];

export const PUZZLE_STYLE_OPTIONS: PuzzleStyleOption[] = [
  { level: 1, label: "스토리 중심", description: "퀴즈 없음" },
  { level: 2, label: "캐주얼", description: "쉬운 단서" },
  { level: 3, label: "밸런스", description: "기본 방탈출" },
  { level: 4, label: "추리 강조", description: "다채로운 퍼즐" },
  { level: 5, label: "하드코어 방탈출", description: "고난도 암호/트릭" },
];

export const LOADING_STATUS_MESSAGES: LoadingStatusMessage[] = [
  {
    minProgress: 0,
    maxProgress: 30,
    message: "AI가 셜록 홈즈 모자를 쓰고 스토리를 분석하는 중...",
  },
  {
    minProgress: 31,
    maxProgress: 70,
    message: "방 탈출 문고리 달고, 자물쇠 비밀번호 숨기는 중...",
  },
  {
    minProgress: 71,
    maxProgress: 99,
    message: "단서가 너무 쉬운지 최종 검수하는 중...",
  },
  {
    minProgress: 100,
    maxProgress: 100,
    message: "방탈출 준비 완료! 에디터로 이동합니다.",
  },
];

export const LOADING_WITTY_MESSAGES = [
  "AI가 셜록 홈즈 모자를 쓰고 스토리를 분석하는 중...",
  "등장인물에게 알리바이를 나눠 주는 중...",
  "방 탈출 문고리 달고, 자물쇠 비밀번호 숨기는 중...",
  "단서가 너무 쉬운지 최종 검수하는 중...",
  "핫스팟 좌표를 0~100% 격자에 배치하는 중...",
  "BGM 프리셋을 장면에 입히는 중...",
];

export const DEFAULT_FORM_STATE = {
  mode: "ai-enriched" as const,
  storyText: "",
  genre: "공포/미스터리" as GameGenre,
  visualStyle: "dark-horror" as const,
  styleReferenceFile: null,
  sceneCountLimit: "standard" as const,
  puzzleStyleLevel: 3 as const,
};

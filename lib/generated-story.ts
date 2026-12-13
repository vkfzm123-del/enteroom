import { BACKGROUND_ASSETS, INITIAL_EDITOR_STATE } from "@/lib/editor-mock-data";
import type {
  BackgroundAsset,
  BgmPreset,
  EditorState,
  Hotspot,
  HotspotTriggerType,
  Scene,
} from "@/types/editor";
import type { CreateFormState, SceneCountLimit } from "@/types/create-form";
import type {
  GeneratedActionType,
  GeneratedBgmPreset,
  GeneratedEscapeRoom,
  GeneratedHotspot,
  GeneratedScene,
  GenerateStoryMode,
  GenerateStoryRequest,
} from "@/types/generated-story";

export const CREATE_FORM_STORAGE_KEY = "create-form";
export const GENERATED_ROOM_STORAGE_KEY = "generated_escape_room";

const SCENE_COUNT_MAP: Record<SceneCountLimit, number> = {
  short: 4,
  standard: 7,
  long: 12,
};

const BGM_PRESETS: GeneratedBgmPreset[] = [
  "horror",
  "mystery",
  "emotional",
  "comic",
];

const ACTION_TYPES: GeneratedActionType[] = ["QUIZ", "NEXT_SCENE", "DIALOGUE"];

export function buildGenerateStoryRequest(
  form: Partial<CreateFormState> | null | undefined,
): GenerateStoryRequest {
  const sceneCountLimit = form?.sceneCountLimit ?? "standard";
  return {
    storyText: form?.storyText?.trim() || "어두운 저택에 갇힌 주인공이 단서를 찾아 탈출한다.",
    mode: form?.mode === "original" ? "original" : "rewrite",
    genre: form?.genre ?? "공포/미스터리",
    style: form?.visualStyle ?? "dark-horror",
    sceneCount: SCENE_COUNT_MAP[sceneCountLimit],
    puzzleLevel: form?.puzzleStyleLevel ?? 3,
  };
}

export function readCreateFormFromStorage(): Partial<CreateFormState> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(CREATE_FORM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CreateFormState>;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function readGeneratedRoomFromStorage(): GeneratedEscapeRoom | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(GENERATED_ROOM_STORAGE_KEY);
    if (!raw) return null;
    return normalizeGeneratedRoom(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function storeGeneratedRoom(room: GeneratedEscapeRoom): void {
  sessionStorage.setItem(GENERATED_ROOM_STORAGE_KEY, JSON.stringify(room));
}

export function resolveSceneCount(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.min(16, Math.max(3, Math.round(value)));
  }
  if (value === "short") return 4;
  if (value === "long") return 12;
  if (value === "standard") return 7;
  const parsed = typeof value === "string" ? Number(value) : NaN;
  if (Number.isFinite(parsed)) {
    return Math.min(16, Math.max(3, Math.round(parsed)));
  }
  return 7;
}

export function resolvePuzzleLevel(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return 3;
  return Math.min(5, Math.max(1, Math.round(parsed)));
}

export function resolveMode(value: unknown): GenerateStoryMode {
  return value === "rewrite" || value === "ai-enriched" ? "rewrite" : "original";
}

export function createFallbackEscapeRoom(
  request?: Partial<GenerateStoryRequest>,
): GeneratedEscapeRoom {
  const genre = request?.genre || "공포/미스터리";
  const puzzleLevel = resolvePuzzleLevel(request?.puzzleLevel);

  return {
    title: "안개 낀 저택의 마지막 초침",
    synopsis:
      "폭풍우 속 고딕 저택에 갇힌 탐정. 괘종시계, 서재 금고, 지하 통로를 거쳐 새벽이 밝기 전에 탈출해야 한다.",
    bgmPreset: genre.includes("코믹")
      ? "comic"
      : genre.includes("로맨스") || genre.includes("감성")
        ? "emotional"
        : "horror",
    scenes: [
      {
        id: "scene_1",
        title: "잠긴 숲속 저택 로비",
        bgImagePrompt:
          "Dark gothic mansion lobby at night, giant grandfather clock, dripping candles, rain on stained-glass windows, cinematic 16:9, moody volumetric lighting",
        dialogue:
          "문이 등 뒤에서 잠겼다. 거대한 괘종시계만 축축한 로비를 째깍거리며, 어디선가 찬 바람이 불어온다.",
        hotspots: [
          {
            id: "hs_1",
            x: 72,
            y: 28,
            label: "낡은 괘종시계 조사하기",
            actionType: "DIALOGUE",
            hint: "시계 바늘이 유독 11시 47분에 멈춰 있다.",
          },
          {
            id: "hs_2",
            x: 18,
            y: 62,
            label: "서쪽 복도로 나아가기",
            actionType: "NEXT_SCENE",
            targetSceneId: "scene_2",
            hint: "먼지 쌓인 계단이 2층 서재로 이어진다.",
          },
        ],
      },
      {
        id: "scene_2",
        title: "먼지 쌓인 2층 서재",
        bgImagePrompt:
          "Vintage study with towering bookshelves, oak desk, small iron safe, amber lamp light, dust motes, cinematic 16:9",
        dialogue:
          "서재 한구석에 작은 금고가 보인다. 일기장 귀퉁이에는 흐릿한 숫자가 남아 있다.",
        hotspots: [
          {
            id: "hs_3",
            x: 34,
            y: 58,
            label: "일기장 펼쳐보기",
            actionType: "DIALOGUE",
            hint:
              puzzleLevel <= 1
                ? "주인공의 독백: ‘시계가 가리키던 그 시각이 열쇠다.’"
                : "‘초침이 멈춘 시각을 네 자리로 적어 보라.’",
          },
          {
            id: "hs_4",
            x: 62,
            y: 46,
            label: "비밀 금고 열기",
            actionType: puzzleLevel <= 1 ? "NEXT_SCENE" : "QUIZ",
            targetSceneId: "scene_3",
            quizQuestion:
              puzzleLevel >= 5
                ? "시계가 멈춘 시각을 24시간제 네 자리와 일기장의 첫 이니셜을 합치면?"
                : "괘종시계가 가리키던 시각(네 자리)은?",
            quizAnswer: puzzleLevel >= 5 ? "1147A" : "1147",
            hint: "로비 시계와 일기장의 메모를 연결해 보세요.",
          },
        ],
      },
      {
        id: "scene_3",
        title: "지하 통로와 새벽 대문",
        bgImagePrompt:
          "Stone basement corridor opening to a forest gate at dawn, warm sunrise, wet cobblestones, hopeful cinematic 16:9",
        dialogue:
          "금고에서 나온 녹슨 열쇠가 지하 빗장에 들어맞는다. 새벽 햇살이 숲길을 비추고, 마침내 대문이 열린다.",
        hotspots: [
          {
            id: "hs_5",
            x: 50,
            y: 70,
            label: "대문을 열고 탈출하기",
            actionType: "DIALOGUE",
            hint: "차가운 공기가 폐로 들어온다. 탈출 성공.",
          },
        ],
      },
    ],
  };
}

export function normalizeGeneratedRoom(raw: unknown): GeneratedEscapeRoom | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  const scenesRaw = Array.isArray(data.scenes) ? data.scenes : [];
  const scenes = scenesRaw
    .map((scene, index) => normalizeScene(scene, index))
    .filter((scene): scene is GeneratedScene => scene !== null);

  if (scenes.length === 0) return null;

  return {
    title: asString(data.title, "무제 방탈출"),
    synopsis: asString(data.synopsis, ""),
    bgmPreset: parseBgmPreset(data.bgmPreset),
    scenes,
  };
}

export function generatedRoomToEditorState(
  room: GeneratedEscapeRoom,
): EditorState {
  const bgm = mapBgmPreset(room.bgmPreset);
  const scenes: Scene[] = room.scenes.map((scene, index) => {
    const background = pickBackground(scene.bgImagePrompt, index);
    return {
      id: scene.id || `scene_${index + 1}`,
      number: index + 1,
      title: scene.title,
      backgroundId: background.id,
      backgroundGradient: background.gradient,
      backgroundEmoji: background.emoji,
      dialogue: scene.dialogue,
      imagePrompt: scene.bgImagePrompt,
      bgm: index === room.scenes.length - 1 && room.scenes.length > 1
        ? "emotional-classic"
        : bgm,
      sfx: index === 0 ? "creak" : index === room.scenes.length - 1 ? "door-open" : "lock-click",
      props: [],
      hotspots: scene.hotspots.map((hotspot, hotspotIndex) =>
        mapHotspot(hotspot, hotspotIndex),
      ),
    };
  });

  return {
    gameTitle: room.title || INITIAL_EDITOR_STATE.gameTitle,
    synopsis: room.synopsis,
    scenes,
    activeSceneId: scenes[0]?.id ?? INITIAL_EDITOR_STATE.activeSceneId,
    selectedHotspotId: null,
    lastSavedAt: new Date(),
  };
}

function normalizeScene(raw: unknown, index: number): GeneratedScene | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  const hotspotsRaw = Array.isArray(data.hotspots) ? data.hotspots : [];
  return {
    id: asString(data.id, `scene_${index + 1}`),
    title: asString(data.title, `씬 ${index + 1}`),
    bgImagePrompt: asString(
      data.bgImagePrompt,
      "Mysterious escape-room interior, cinematic 16:9",
    ),
    dialogue: asString(data.dialogue, ""),
    hotspots: hotspotsRaw.map((hotspot, hotspotIndex) =>
      normalizeHotspot(hotspot, index, hotspotIndex),
    ),
  };
}

function normalizeHotspot(
  raw: unknown,
  sceneIndex: number,
  hotspotIndex: number,
): GeneratedHotspot {
  const data = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const actionType = parseActionType(data.actionType);
  return {
    id: asString(data.id, `hs_${sceneIndex + 1}_${hotspotIndex + 1}`),
    x: clampPercent(data.x, 50),
    y: clampPercent(data.y, 50),
    label: asString(data.label, "조사하기"),
    actionType,
    targetSceneId: asOptionalString(data.targetSceneId),
    quizQuestion: asOptionalString(data.quizQuestion),
    quizAnswer: asOptionalString(data.quizAnswer),
    hint: asOptionalString(data.hint),
  };
}

function mapHotspot(hotspot: GeneratedHotspot, index: number): Hotspot {
  return {
    id: hotspot.id || `hs-${index + 1}`,
    label: hotspot.label,
    x: hotspot.x,
    y: hotspot.y,
    width: 10,
    height: 10,
    shape: "pin",
    triggerType: mapActionType(hotspot.actionType),
    targetSceneId: hotspot.targetSceneId,
    quizQuestion: hotspot.quizQuestion,
    quizPassword: hotspot.quizAnswer,
    dialogueText: hotspot.hint,
    hint: hotspot.hint,
  };
}

function mapActionType(actionType: GeneratedActionType): HotspotTriggerType {
  if (actionType === "QUIZ") return "quiz-unlock";
  if (actionType === "NEXT_SCENE") return "go-to-scene";
  return "show-dialogue";
}

function mapBgmPreset(preset: GeneratedBgmPreset): BgmPreset {
  if (preset === "emotional") return "emotional-classic";
  if (preset === "comic") return "comic-casual";
  return "horror-mystery";
}

function pickBackground(prompt: string, index: number): BackgroundAsset {
  const text = prompt.toLowerCase();
  if (text.includes("librar") || text.includes("study") || text.includes("book")) {
    return BACKGROUND_ASSETS[1];
  }
  if (text.includes("passage") || text.includes("corridor") || text.includes("basement")) {
    return BACKGROUND_ASSETS[2];
  }
  if (text.includes("lobby") || text.includes("mansion") || text.includes("hall")) {
    return BACKGROUND_ASSETS[3];
  }
  if (text.includes("sunrise") || text.includes("dawn") || text.includes("gate") || text.includes("forest")) {
    return BACKGROUND_ASSETS[4];
  }
  if (text.includes("dungeon") || text.includes("cellar") || text.includes("stone")) {
    return BACKGROUND_ASSETS[5];
  }
  return BACKGROUND_ASSETS[index % BACKGROUND_ASSETS.length];
}

function parseBgmPreset(value: unknown): GeneratedBgmPreset {
  return BGM_PRESETS.includes(value as GeneratedBgmPreset)
    ? (value as GeneratedBgmPreset)
    : "mystery";
}

function parseActionType(value: unknown): GeneratedActionType {
  return ACTION_TYPES.includes(value as GeneratedActionType)
    ? (value as GeneratedActionType)
    : "DIALOGUE";
}

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function clampPercent(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(100, Math.max(0, parsed));
}

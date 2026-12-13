import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { storyText, mode, genre, style, sceneCount, puzzleLevel } = body;

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error('GEMINI_API_KEY가 .env.local 파일에 설정되지 않았습니다.');
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    
    // 🔥 사용 중이신 모델명으로 정확히 반영
    const model = genAI.getGenerativeModel({
      model: 'Gemini 3.8 Flash TTS', 
      generationConfig: { responseMimeType: 'application/json' },
    });

    const systemPrompt = `
    당신은 비주얼 노벨 및 방탈출 게임 시나리오 최고 기획자입니다.
    유저가 제공한 스토리를 바탕으로 상호작용 가능한 방탈출 게임 JSON 데이터를 생성하세요.

    [설정값]
    - 모드: ${mode === 'rewrite' ? '스토리 각색 및 퍼즐 개연성 보완' : '원문 고수'}
    - 장르: ${genre}
    - 시각적 스타일: ${style}
    - 난이도 단계 (1~5): ${puzzleLevel}
    - 씬 개수: ${sceneCount}

    [출력 JSON 스키마 - 반드시 이 구조를 엄격히 준수할 것]
    {
      "title": "게임을 대표하는 매력적인 제목",
      "synopsis": "전체 줄거리 요약",
      "bgmPreset": "horror" | "mystery" | "emotional" | "comic",
      "scenes": [
        {
          "id": "scene_1",
          "title": "장소/씬 이름",
          "bgImagePrompt": "A detailed English prompt to generate background image for this room",
          "dialogue": "상황 설명 문구 및 등장인물 대사",
          "hotspots": [
            {
              "id": "hs_1",
              "x": 50,
              "y": 60,
              "label": "조사할 단서/오브젝트 이름",
              "actionType": "QUIZ" | "NEXT_SCENE" | "DIALOGUE",
              "targetSceneId": "scene_2",
              "quizQuestion": "퀴즈 문제 (QUIZ일 때만)",
              "quizAnswer": "정답 (QUIZ일 때만)",
              "hint": "힌트 문구"
            }
          ]
        }
      ]
    }
    `;

    const result = await model.generateContent([
      systemPrompt,
      `[유저의 입력 스토리]\n${storyText || '어두운 방 안에서 깨어났다. 문은 잠겨있다.'}`
    ]);

    const responseText = result.response.text();
    const parsedData = JSON.parse(responseText);

    return NextResponse.json(parsedData);
  } catch (error: any) {
    // 💡 에러를 숨기지 않고 터미널에 원문 그대로 출력하도록 수정
    console.error('Gemini API 실제 에러 발생:', error);
    return NextResponse.json(
      { error: error.message || 'AI 스토리 생성 중 오류가 발생했습니다.' }, 
      { status: 500 }
    );
  }
}
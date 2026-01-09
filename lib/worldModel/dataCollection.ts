import OpenAI from 'openai';
import { ExtractedData, DesignElements } from './types';

/**
 * 추출된 데이터를 기반으로 디자인 제안을 수집합니다.
 */
export async function collectDesignSuggestions(
  extractedData: ExtractedData,
  openaiApiKey?: string
): Promise<{
  textSuggestions: string[];
  buttonSuggestions: string[];
  layoutSuggestions: string[];
}> {
  if (!openaiApiKey) {
    // API 키가 없을 경우 기본 제안 반환
    return {
      textSuggestions: ['Welcome', 'Get Started', 'Explore More'],
      buttonSuggestions: ['Start Now', 'Learn More', 'Contact Us'],
      layoutSuggestions: ['centered', 'top-aligned', 'bottom-aligned'],
    };
  }

  try {
    const openai = new OpenAI({ apiKey: openaiApiKey });

    const prompt = `
이미지 분석 데이터를 기반으로 디자인 제안을 해주세요:

분위기: ${extractedData.mood.mood}
에너지: ${extractedData.mood.energy}
스타일: ${extractedData.mood.style}
키워드: ${extractedData.mood.keywords.join(', ')}
색온도: ${extractedData.colors.temperature}
밝기: ${(extractedData.colors.brightness * 100).toFixed(0)}%

다음 형식의 JSON으로 응답해주세요:
{
  "textSuggestions": ["제목 텍스트 3개 제안"],
  "buttonSuggestions": ["버튼 라벨 3개 제안"],
  "layoutSuggestions": ["레이아웃 스타일 3개 제안"]
}
`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: 'You are a professional UI/UX designer. Provide design suggestions in Korean.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 500,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    return JSON.parse(content);
  } catch (error) {
    console.error('디자인 제안 수집 오류:', error);
    return {
      textSuggestions: ['Welcome', 'Get Started', 'Explore More'],
      buttonSuggestions: ['Start Now', 'Learn More', 'Contact Us'],
      layoutSuggestions: ['centered', 'top-aligned', 'bottom-aligned'],
    };
  }
}

/**
 * 추출된 데이터를 기반으로 최적의 디자인 요소를 생성합니다.
 */
export async function generateDesignElements(
  extractedData: ExtractedData,
  suggestions: {
    textSuggestions: string[];
    buttonSuggestions: string[];
    layoutSuggestions: string[];
  }
): Promise<DesignElements> {
  const { metadata, layout, colors } = extractedData;
  const { width, height } = metadata;
  const { contentArea } = layout;

  // 텍스트 색상 결정 (밝기에 따라)
  const textColor = colors.brightness > 0.5 ? '#1a1a1a' : '#ffffff';
  const buttonBgColor = colors.dominant[0] || '#4F46E5';
  const buttonTextColor = colors.brightness > 0.5 ? '#ffffff' : '#1a1a1a';

  // 텍스트 요소 생성
  const text = suggestions.textSuggestions.slice(0, 2).map((content, index) => ({
    content,
    position: {
      x: contentArea.x + contentArea.width / 2,
      y: contentArea.y + (index * 80) + 50,
    },
    fontSize: index === 0 ? Math.min(width / 15, 48) : Math.min(width / 20, 32),
    fontFamily: 'Arial, sans-serif',
    color: textColor,
    align: 'center' as const,
  }));

  // 버튼 요소 생성
  const buttonWidth = Math.min(width / 3, 200);
  const buttonHeight = 50;
  const buttons = suggestions.buttonSuggestions.slice(0, 2).map((label, index) => ({
    label,
    position: {
      x: contentArea.x + contentArea.width / 2 - buttonWidth / 2,
      y: height - contentArea.y - buttonHeight - (index * 70) - 30,
    },
    width: buttonWidth,
    height: buttonHeight,
    backgroundColor: buttonBgColor,
    textColor: buttonTextColor,
    borderRadius: 8,
  }));

  return { text, buttons };
}

/**
 * 전체 데이터 수집 프로세스를 실행합니다.
 */
export async function collectAllData(
  extractedData: ExtractedData,
  openaiApiKey?: string
): Promise<DesignElements> {
  const suggestions = await collectDesignSuggestions(extractedData, openaiApiKey);
  const designElements = await generateDesignElements(extractedData, suggestions);
  return designElements;
}

import sharp from 'sharp';
import OpenAI from 'openai';
import { ExtractedData, ImageMetadata, ColorInfo, LayoutInfo, MoodAnalysis } from './types';

/**
 * 이미지에서 메타데이터를 추출합니다.
 */
export async function extractMetadata(imageBuffer: Buffer): Promise<ImageMetadata> {
  const image = sharp(imageBuffer);
  const metadata = await image.metadata();

  return {
    width: metadata.width || 0,
    height: metadata.height || 0,
    format: metadata.format || 'unknown',
    space: metadata.space || 'unknown',
    channels: metadata.channels || 0,
    hasAlpha: metadata.hasAlpha || false,
  };
}

/**
 * 이미지의 색상 정보를 분석합니다.
 */
export async function analyzeColors(imageBuffer: Buffer): Promise<ColorInfo> {
  const image = sharp(imageBuffer);

  // 이미지를 8x8로 축소하여 주요 색상 추출
  const { data, info } = await image
    .resize(8, 8, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const colors: { [key: string]: number } = {};
  let totalBrightness = 0;
  let redSum = 0, blueSum = 0;

  // 픽셀별 색상 분석
  for (let i = 0; i < data.length; i += info.channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // RGB를 HEX로 변환
    const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    colors[hex] = (colors[hex] || 0) + 1;

    // 밝기 계산 (0-255)
    const brightness = (r + g + b) / 3;
    totalBrightness += brightness;

    redSum += r;
    blueSum += b;
  }

  const pixelCount = data.length / info.channels;
  const avgBrightness = totalBrightness / pixelCount;

  // 주요 색상 정렬
  const sortedColors = Object.entries(colors)
    .sort((a, b) => b[1] - a[1])
    .map(([color]) => color);

  // 색온도 판단 (빨강 > 파랑이면 따뜻함)
  const avgRed = redSum / pixelCount;
  const avgBlue = blueSum / pixelCount;
  const temperature = avgRed > avgBlue + 20 ? 'warm' : avgBlue > avgRed + 20 ? 'cool' : 'neutral';

  return {
    dominant: sortedColors.slice(0, 3),
    palette: sortedColors.slice(0, 8),
    brightness: avgBrightness / 255,
    contrast: 0.5, // 추후 고도화
    temperature,
  };
}

/**
 * 이미지의 레이아웃 정보를 분석합니다.
 */
export async function analyzeLayout(imageBuffer: Buffer, metadata: ImageMetadata): Promise<LayoutInfo> {
  const { width, height } = metadata;

  // 기본 여백 계산 (이미지 크기의 5%)
  const defaultPadding = Math.min(width, height) * 0.05;

  return {
    padding: {
      top: defaultPadding,
      right: defaultPadding,
      bottom: defaultPadding,
      left: defaultPadding,
    },
    contentArea: {
      x: defaultPadding,
      y: defaultPadding,
      width: width - defaultPadding * 2,
      height: height - defaultPadding * 2,
    },
    aspectRatio: width / height,
  };
}

/**
 * OpenAI Vision API를 사용하여 이미지의 mood와 객체를 분석합니다.
 */
export async function analyzeMoodAndObjects(
  imageBuffer: Buffer,
  apiKey?: string
): Promise<{ mood: MoodAnalysis; objects: string[] }> {
  if (!apiKey) {
    // API 키가 없을 경우 기본값 반환
    return {
      mood: {
        mood: 'neutral',
        energy: 'medium',
        style: 'modern',
        keywords: ['general', 'design'],
      },
      objects: [],
    };
  }

  try {
    const openai = new OpenAI({ apiKey });
    const base64Image = imageBuffer.toString('base64');

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `이미지를 분석하여 다음 정보를 JSON 형식으로 제공해주세요:
              1. mood: 이미지의 전반적인 분위기 (예: cheerful, calm, energetic, mysterious)
              2. energy: 에너지 레벨 (high, medium, low 중 하나)
              3. style: 스타일 (예: modern, vintage, minimalist, artistic)
              4. keywords: 이미지를 설명하는 키워드 3-5개
              5. objects: 이미지에 보이는 주요 객체들

              JSON 형식:
              {
                "mood": "string",
                "energy": "high|medium|low",
                "style": "string",
                "keywords": ["string"],
                "objects": ["string"]
              }`,
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:image/jpeg;base64,${base64Image}`,
              },
            },
          ],
        },
      ],
      max_tokens: 500,
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    const parsed = JSON.parse(content);

    return {
      mood: {
        mood: parsed.mood || 'neutral',
        energy: parsed.energy || 'medium',
        style: parsed.style || 'modern',
        keywords: parsed.keywords || [],
      },
      objects: parsed.objects || [],
    };
  } catch (error) {
    console.error('Vision API 분석 오류:', error);
    // 오류 시 기본값 반환
    return {
      mood: {
        mood: 'neutral',
        energy: 'medium',
        style: 'modern',
        keywords: ['general'],
      },
      objects: [],
    };
  }
}

/**
 * 이미지에서 모든 데이터를 추출합니다.
 */
export async function extractAllData(
  imageBuffer: Buffer,
  openaiApiKey?: string
): Promise<ExtractedData> {
  const metadata = await extractMetadata(imageBuffer);
  const colors = await analyzeColors(imageBuffer);
  const layout = await analyzeLayout(imageBuffer, metadata);
  const { mood, objects } = await analyzeMoodAndObjects(imageBuffer, openaiApiKey);

  return {
    metadata,
    colors,
    layout,
    mood,
    objects,
    timestamp: Date.now(),
  };
}

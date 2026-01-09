import sharp from 'sharp';
import { RetouchSettings, ExtractedData } from './types';

/**
 * 이미지의 밝기를 조정합니다.
 * @param value -1.0 ~ 1.0 (음수: 어둡게, 양수: 밝게)
 */
export async function adjustBrightness(imageBuffer: Buffer, value: number): Promise<Buffer> {
  const multiplier = 1 + value;

  return await sharp(imageBuffer)
    .modulate({
      brightness: multiplier,
    })
    .png()
    .toBuffer();
}

/**
 * 이미지의 대비를 조정합니다.
 */
export async function adjustContrast(imageBuffer: Buffer, value: number): Promise<Buffer> {
  // Sharp는 대비를 직접 조정하는 API가 없으므로 linear를 사용
  const factor = (1 + value) * 255;
  const intercept = 128 * (1 - (1 + value));

  return await sharp(imageBuffer)
    .linear(factor / 255, intercept)
    .png()
    .toBuffer();
}

/**
 * 이미지의 채도를 조정합니다.
 * @param value -1.0 ~ 1.0 (음수: 채도 감소, 양수: 채도 증가)
 */
export async function adjustSaturation(imageBuffer: Buffer, value: number): Promise<Buffer> {
  const saturation = 1 + value;

  return await sharp(imageBuffer)
    .modulate({
      saturation,
    })
    .png()
    .toBuffer();
}

/**
 * 이미지를 선명하게 합니다.
 */
export async function sharpenImage(imageBuffer: Buffer, strength: number = 1.0): Promise<Buffer> {
  const sigma = Math.max(0.5, 1.0 - strength * 0.5);
  const flat = 1.0;
  const jagged = 2.0 + strength;

  return await sharp(imageBuffer)
    .sharpen({
      sigma,
      flat,
      jagged,
    })
    .png()
    .toBuffer();
}

/**
 * 이미지의 색온도를 조정합니다.
 * @param value -1.0 ~ 1.0 (음수: 차갑게, 양수: 따뜻하게)
 */
export async function adjustWarmth(imageBuffer: Buffer, value: number): Promise<Buffer> {
  // 색온도 조정을 위해 RGB 채널별로 조정
  const warmthMatrix = value > 0
    ? [
        1 + value * 0.2, 0, 0,                    // Red 증가
        0, 1, 0,                                  // Green 유지
        0, 0, 1 - value * 0.2,                    // Blue 감소
      ]
    : [
        1 + value * 0.2, 0, 0,                    // Red 감소
        0, 1, 0,                                  // Green 유지
        0, 0, 1 - value * 0.2,                    // Blue 증가
      ];

  return await sharp(imageBuffer)
    .recomb([
      [warmthMatrix[0], warmthMatrix[1], warmthMatrix[2]],
      [warmthMatrix[3], warmthMatrix[4], warmthMatrix[5]],
      [warmthMatrix[6], warmthMatrix[7], warmthMatrix[8]],
    ])
    .png()
    .toBuffer();
}

/**
 * 비네팅 효과를 추가합니다 (가장자리를 어둡게).
 */
export async function addVignette(
  imageBuffer: Buffer,
  strength: number = 0.3
): Promise<Buffer> {
  const image = sharp(imageBuffer);
  const metadata = await image.metadata();

  if (!metadata.width || !metadata.height) {
    throw new Error('Invalid image metadata');
  }

  // 방사형 그라데이션 SVG 생성
  const vignetteSvg = `
    <svg width="${metadata.width}" height="${metadata.height}">
      <defs>
        <radialGradient id="vignette">
          <stop offset="50%" style="stop-color:rgb(0,0,0);stop-opacity:0" />
          <stop offset="100%" style="stop-color:rgb(0,0,0);stop-opacity:${strength}" />
        </radialGradient>
      </defs>
      <rect width="${metadata.width}" height="${metadata.height}" fill="url(#vignette)" />
    </svg>
  `;

  return await image
    .composite([
      {
        input: Buffer.from(vignetteSvg),
        blend: 'over',
      },
    ])
    .png()
    .toBuffer();
}

/**
 * 추출된 데이터를 기반으로 자동 리터치 설정을 생성합니다.
 */
export function generateAutoRetouchSettings(extractedData: ExtractedData): RetouchSettings {
  const { colors, mood } = extractedData;

  // 밝기 조정 (너무 어두우면 밝게, 너무 밝으면 약간 어둡게)
  let brightness = 0;
  if (colors.brightness < 0.3) {
    brightness = 0.2; // 20% 밝게
  } else if (colors.brightness > 0.8) {
    brightness = -0.1; // 10% 어둡게
  }

  // 대비 조정 (에너지에 따라)
  const contrast = mood.energy === 'high' ? 0.15 : mood.energy === 'low' ? -0.1 : 0.05;

  // 채도 조정 (에너지와 무드에 따라)
  let saturation = 0;
  if (mood.energy === 'high') {
    saturation = 0.2;
  } else if (mood.energy === 'low') {
    saturation = -0.15;
  }

  // 선명도 (고에너지 이미지는 선명하게)
  const sharpness = mood.energy === 'high' ? 0.8 : mood.energy === 'low' ? 0.3 : 0.5;

  // 색온도 (이미지의 기존 색온도 강화)
  const warmth =
    colors.temperature === 'warm' ? 0.15 : colors.temperature === 'cool' ? -0.15 : 0;

  return {
    brightness,
    contrast,
    saturation,
    sharpness,
    warmth,
  };
}

/**
 * 리터치 설정을 적용하여 이미지를 개선합니다.
 */
export async function applyRetouch(
  imageBuffer: Buffer,
  settings: RetouchSettings,
  options?: {
    addVignette?: boolean;
    vignetteStrength?: number;
  }
): Promise<Buffer> {
  let retouchedImage = imageBuffer;

  // 1. 밝기 조정
  if (settings.brightness !== 0) {
    retouchedImage = await adjustBrightness(retouchedImage, settings.brightness);
  }

  // 2. 대비 조정
  if (settings.contrast !== 0) {
    retouchedImage = await adjustContrast(retouchedImage, settings.contrast);
  }

  // 3. 채도 조정
  if (settings.saturation !== 0) {
    retouchedImage = await adjustSaturation(retouchedImage, settings.saturation);
  }

  // 4. 선명도 조정
  if (settings.sharpness !== 0) {
    retouchedImage = await sharpenImage(retouchedImage, settings.sharpness);
  }

  // 5. 색온도 조정
  if (settings.warmth !== 0) {
    retouchedImage = await adjustWarmth(retouchedImage, settings.warmth);
  }

  // 6. 비네팅 효과 (옵션)
  if (options?.addVignette) {
    retouchedImage = await addVignette(retouchedImage, options.vignetteStrength || 0.3);
  }

  return retouchedImage;
}

/**
 * 자동 리터치를 수행합니다.
 */
export async function autoRetouch(
  imageBuffer: Buffer,
  extractedData: ExtractedData,
  options?: {
    addVignette?: boolean;
    vignetteStrength?: number;
  }
): Promise<Buffer> {
  const settings = generateAutoRetouchSettings(extractedData);
  return await applyRetouch(imageBuffer, settings, options);
}

import sharp from 'sharp';
import { ExtractedData } from './types';

/**
 * 이미지에 여백을 추가합니다.
 */
export async function addPadding(
  imageBuffer: Buffer,
  padding: { top: number; right: number; bottom: number; left: number },
  backgroundColor?: string
): Promise<Buffer> {
  const image = sharp(imageBuffer);
  const metadata = await image.metadata();

  if (!metadata.width || !metadata.height) {
    throw new Error('Invalid image metadata');
  }

  const newWidth = metadata.width + padding.left + padding.right;
  const newHeight = metadata.height + padding.top + padding.bottom;

  // 배경색이 지정되지 않으면 흰색 사용
  const bgColor = backgroundColor || '#ffffff';

  return await sharp({
    create: {
      width: newWidth,
      height: newHeight,
      channels: 4,
      background: bgColor,
    },
  })
    .composite([
      {
        input: imageBuffer,
        top: Math.round(padding.top),
        left: Math.round(padding.left),
      },
    ])
    .png()
    .toBuffer();
}

/**
 * 이미지 크기를 조정합니다.
 */
export async function resizeImage(
  imageBuffer: Buffer,
  width?: number,
  height?: number,
  fit: 'cover' | 'contain' | 'fill' = 'contain'
): Promise<Buffer> {
  return await sharp(imageBuffer)
    .resize(width, height, { fit })
    .png()
    .toBuffer();
}

/**
 * 이미지를 블러 처리합니다 (배경용).
 */
export async function blurImage(imageBuffer: Buffer, sigma: number = 10): Promise<Buffer> {
  return await sharp(imageBuffer).blur(sigma).png().toBuffer();
}

/**
 * 이미지에 그라데이션 오버레이를 추가합니다.
 */
export async function addGradientOverlay(
  imageBuffer: Buffer,
  direction: 'vertical' | 'horizontal' = 'vertical',
  opacity: number = 0.3
): Promise<Buffer> {
  const image = sharp(imageBuffer);
  const metadata = await image.metadata();

  if (!metadata.width || !metadata.height) {
    throw new Error('Invalid image metadata');
  }

  // SVG로 그라데이션 생성
  const gradientSvg =
    direction === 'vertical'
      ? `
    <svg width="${metadata.width}" height="${metadata.height}">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color:rgb(0,0,0);stop-opacity:${opacity}" />
          <stop offset="100%" style="stop-color:rgb(0,0,0);stop-opacity:0" />
        </linearGradient>
      </defs>
      <rect width="${metadata.width}" height="${metadata.height}" fill="url(#grad)" />
    </svg>
  `
      : `
    <svg width="${metadata.width}" height="${metadata.height}">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:rgb(0,0,0);stop-opacity:${opacity}" />
          <stop offset="100%" style="stop-color:rgb(0,0,0);stop-opacity:0" />
        </linearGradient>
      </defs>
      <rect width="${metadata.width}" height="${metadata.height}" fill="url(#grad)" />
    </svg>
  `;

  return await image
    .composite([
      {
        input: Buffer.from(gradientSvg),
        blend: 'over',
      },
    ])
    .png()
    .toBuffer();
}

/**
 * 추출된 데이터를 기반으로 이미지를 가공합니다.
 */
export async function processImage(
  imageBuffer: Buffer,
  extractedData: ExtractedData,
  options?: {
    addPaddingEnabled?: boolean;
    paddingMultiplier?: number;
    addGradient?: boolean;
    maxWidth?: number;
    maxHeight?: number;
  }
): Promise<Buffer> {
  let processedImage = imageBuffer;

  // 1. 크기 조정 (옵션)
  if (options?.maxWidth || options?.maxHeight) {
    processedImage = await resizeImage(
      processedImage,
      options.maxWidth,
      options.maxHeight,
      'contain'
    );
  }

  // 2. 여백 추가
  if (options?.addPaddingEnabled !== false) {
    const multiplier = options?.paddingMultiplier || 1.5;
    const padding = {
      top: extractedData.layout.padding.top * multiplier,
      right: extractedData.layout.padding.right * multiplier,
      bottom: extractedData.layout.padding.bottom * multiplier,
      left: extractedData.layout.padding.left * multiplier,
    };

    // 배경색은 주요 색상의 밝은 버전 사용
    const bgColor = extractedData.colors.brightness > 0.5 ? '#f5f5f5' : '#2a2a2a';
    processedImage = await addPadding(processedImage, padding, bgColor);
  }

  // 3. 그라데이션 오버레이 (옵션)
  if (options?.addGradient) {
    processedImage = await addGradientOverlay(processedImage, 'vertical', 0.2);
  }

  return processedImage;
}

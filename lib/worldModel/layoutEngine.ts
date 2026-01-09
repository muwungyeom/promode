import sharp from 'sharp';
import { DesignElements } from './types';

/**
 * SVG 텍스트 요소를 생성합니다.
 */
function createTextSvg(
  text: string,
  x: number,
  y: number,
  fontSize: number,
  color: string,
  align: 'left' | 'center' | 'right',
  fontFamily: string,
  strokeColor?: string,
  strokeWidth?: number
): string {
  const textAnchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
  const stroke = strokeColor ? `stroke="${strokeColor}" stroke-width="${strokeWidth || 2}"` : '';

  return `
    <text
      x="${x}"
      y="${y}"
      font-size="${fontSize}"
      font-family="${fontFamily}"
      fill="${color}"
      text-anchor="${textAnchor}"
      font-weight="bold"
      ${stroke}
    >${escapeXml(text)}</text>
  `;
}

/**
 * SVG 버튼 요소를 생성합니다.
 */
function createButtonSvg(
  label: string,
  x: number,
  y: number,
  width: number,
  height: number,
  backgroundColor: string,
  textColor: string,
  borderRadius: number
): string {
  const textX = x + width / 2;
  const textY = y + height / 2 + 5; // 텍스트 중앙 정렬을 위한 오프셋

  return `
    <rect
      x="${x}"
      y="${y}"
      width="${width}"
      height="${height}"
      rx="${borderRadius}"
      ry="${borderRadius}"
      fill="${backgroundColor}"
    />
    <text
      x="${textX}"
      y="${textY}"
      font-size="16"
      font-family="Arial, sans-serif"
      fill="${textColor}"
      text-anchor="middle"
      dominant-baseline="middle"
      font-weight="600"
    >${escapeXml(label)}</text>
  `;
}

/**
 * XML 특수 문자를 이스케이프합니다.
 */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * 이미지에 텍스트를 추가합니다.
 */
export async function addTextToImage(
  imageBuffer: Buffer,
  textElements: NonNullable<DesignElements['text']>
): Promise<Buffer> {
  const image = sharp(imageBuffer);
  const metadata = await image.metadata();

  if (!metadata.width || !metadata.height) {
    throw new Error('Invalid image metadata');
  }

  // SVG 요소들을 생성
  const textSvgElements = textElements
    .map((text) => {
      // 텍스트에 외곽선 추가 (가독성 향상)
      const strokeColor = text.color === '#ffffff' ? '#000000' : '#ffffff';
      return createTextSvg(
        text.content,
        text.position.x,
        text.position.y,
        text.fontSize,
        text.color,
        text.align,
        text.fontFamily,
        strokeColor,
        text.fontSize / 20
      );
    })
    .join('');

  // 전체 SVG 생성
  const svg = `
    <svg width="${metadata.width}" height="${metadata.height}">
      ${textSvgElements}
    </svg>
  `;

  return await image
    .composite([
      {
        input: Buffer.from(svg),
        blend: 'over',
      },
    ])
    .png()
    .toBuffer();
}

/**
 * 이미지에 버튼을 추가합니다.
 */
export async function addButtonsToImage(
  imageBuffer: Buffer,
  buttonElements: NonNullable<DesignElements['buttons']>
): Promise<Buffer> {
  const image = sharp(imageBuffer);
  const metadata = await image.metadata();

  if (!metadata.width || !metadata.height) {
    throw new Error('Invalid image metadata');
  }

  // SVG 버튼 요소들을 생성
  const buttonSvgElements = buttonElements
    .map((button) =>
      createButtonSvg(
        button.label,
        button.position.x,
        button.position.y,
        button.width,
        button.height,
        button.backgroundColor,
        button.textColor,
        button.borderRadius
      )
    )
    .join('');

  // 전체 SVG 생성
  const svg = `
    <svg width="${metadata.width}" height="${metadata.height}">
      ${buttonSvgElements}
    </svg>
  `;

  return await image
    .composite([
      {
        input: Buffer.from(svg),
        blend: 'over',
      },
    ])
    .png()
    .toBuffer();
}

/**
 * 이미지에 디자인 요소들을 추가합니다.
 */
export async function addDesignElements(
  imageBuffer: Buffer,
  designElements: DesignElements
): Promise<Buffer> {
  let resultImage = imageBuffer;

  // 1. 텍스트 추가
  if (designElements.text && designElements.text.length > 0) {
    resultImage = await addTextToImage(resultImage, designElements.text);
  }

  // 2. 버튼 추가
  if (designElements.buttons && designElements.buttons.length > 0) {
    resultImage = await addButtonsToImage(resultImage, designElements.buttons);
  }

  return resultImage;
}

/**
 * 여러 레이아웃 옵션을 생성합니다.
 */
export async function generateLayoutVariations(
  imageBuffer: Buffer,
  designElements: DesignElements
): Promise<{ layout: string; image: Buffer }[]> {
  const variations: { layout: string; image: Buffer }[] = [];

  // 원본 레이아웃
  variations.push({
    layout: 'default',
    image: await addDesignElements(imageBuffer, designElements),
  });

  // 텍스트만
  if (designElements.text) {
    variations.push({
      layout: 'text-only',
      image: await addDesignElements(imageBuffer, { text: designElements.text }),
    });
  }

  // 버튼만
  if (designElements.buttons) {
    variations.push({
      layout: 'buttons-only',
      image: await addDesignElements(imageBuffer, { buttons: designElements.buttons }),
    });
  }

  return variations;
}

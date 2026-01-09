import { extractAllData } from './dataExtraction';
import { collectAllData } from './dataCollection';
import { processImage } from './imageProcessing';
import { addDesignElements } from './layoutEngine';
import { autoRetouch } from './designRetouch';
import { WorldModelResult, PipelineStep } from './types';

/**
 * 월드 모델 디자인 시스템의 전체 파이프라인을 실행합니다.
 */
export async function runWorldModelPipeline(
  imageBuffer: Buffer,
  openaiApiKey?: string,
  options?: {
    skipVisionAnalysis?: boolean;
    skipDesignSuggestions?: boolean;
    addPadding?: boolean;
    paddingMultiplier?: number;
    addGradient?: boolean;
    addVignette?: boolean;
    maxWidth?: number;
    maxHeight?: number;
  }
): Promise<WorldModelResult> {
  const startTime = Date.now();
  const steps: PipelineStep[] = [];

  // Step 1: 데이터 추출
  const step1Start = Date.now();
  steps.push({
    step: 1,
    name: '데이터 추출 (객체인식, 메타데이터, 여백, 컬러, mood)',
    status: 'processing',
    timestamp: step1Start,
  });

  let extractedData;
  try {
    extractedData = await extractAllData(
      imageBuffer,
      options?.skipVisionAnalysis ? undefined : openaiApiKey
    );
    steps[0].status = 'completed';
    steps[0].result = {
      metadata: extractedData.metadata,
      colors: extractedData.colors,
      mood: extractedData.mood,
      objects: extractedData.objects,
    };
  } catch (error) {
    steps[0].status = 'error';
    steps[0].error = error instanceof Error ? error.message : 'Unknown error';
    throw error;
  }

  // Step 2: 데이터 수집
  const step2Start = Date.now();
  steps.push({
    step: 2,
    name: '추출 데이터 기반 데이터 수집',
    status: 'processing',
    timestamp: step2Start,
  });

  let designElements;
  try {
    designElements = await collectAllData(
      extractedData,
      options?.skipDesignSuggestions ? undefined : openaiApiKey
    );
    steps[1].status = 'completed';
    steps[1].result = {
      textCount: designElements.text?.length || 0,
      buttonCount: designElements.buttons?.length || 0,
    };
  } catch (error) {
    steps[1].status = 'error';
    steps[1].error = error instanceof Error ? error.message : 'Unknown error';
    throw error;
  }

  // Step 3: 이미지 가공처리
  const step3Start = Date.now();
  steps.push({
    step: 3,
    name: '이미지 가공처리 (여백 추가)',
    status: 'processing',
    timestamp: step3Start,
  });

  let processedImage;
  try {
    processedImage = await processImage(imageBuffer, extractedData, {
      addPaddingEnabled: options?.addPadding !== false,
      paddingMultiplier: options?.paddingMultiplier,
      addGradient: options?.addGradient,
      maxWidth: options?.maxWidth,
      maxHeight: options?.maxHeight,
    });
    steps[2].status = 'completed';
  } catch (error) {
    steps[2].status = 'error';
    steps[2].error = error instanceof Error ? error.message : 'Unknown error';
    throw error;
  }

  // Step 4: 텍스트 및 버튼 안착
  const step4Start = Date.now();
  steps.push({
    step: 4,
    name: '텍스트 및 버튼 안착',
    status: 'processing',
    timestamp: step4Start,
  });

  let layoutImage;
  try {
    layoutImage = await addDesignElements(processedImage, designElements);
    steps[3].status = 'completed';
  } catch (error) {
    steps[3].status = 'error';
    steps[3].error = error instanceof Error ? error.message : 'Unknown error';
    throw error;
  }

  // Step 5: 디자인 리터치
  const step5Start = Date.now();
  steps.push({
    step: 5,
    name: '디자인 리터치 (선명도, 색상, 조명)',
    status: 'processing',
    timestamp: step5Start,
  });

  let retouchedImage;
  try {
    retouchedImage = await autoRetouch(layoutImage, extractedData, {
      addVignette: options?.addVignette,
    });
    steps[4].status = 'completed';
  } catch (error) {
    steps[4].status = 'error';
    steps[4].error = error instanceof Error ? error.message : 'Unknown error';
    throw error;
  }

  // Step 6: 최종 결과물 준비
  const step6Start = Date.now();
  steps.push({
    step: 6,
    name: '최종 결과물 생성',
    status: 'processing',
    timestamp: step6Start,
  });

  try {
    const totalProcessingTime = Date.now() - startTime;

    // 이미지들을 Base64로 변환
    const originalImageBase64 = `data:image/png;base64,${imageBuffer.toString('base64')}`;
    const processedImageBase64 = `data:image/png;base64,${processedImage.toString('base64')}`;
    const layoutImageBase64 = `data:image/png;base64,${layoutImage.toString('base64')}`;
    const retouchedImageBase64 = `data:image/png;base64,${retouchedImage.toString('base64')}`;

    steps[5].status = 'completed';

    const result: WorldModelResult = {
      originalImage: originalImageBase64,
      extractedData,
      processedImage: processedImageBase64,
      layoutImage: layoutImageBase64,
      retouchedImage: retouchedImageBase64,
      finalImage: retouchedImageBase64,
      steps,
      metadata: {
        totalProcessingTime,
        createdAt: new Date().toISOString(),
      },
    };

    return result;
  } catch (error) {
    steps[5].status = 'error';
    steps[5].error = error instanceof Error ? error.message : 'Unknown error';
    throw error;
  }
}

/**
 * 파이프라인의 특정 단계만 실행합니다.
 */
export async function runPartialPipeline(
  imageBuffer: Buffer,
  steps: ('extract' | 'collect' | 'process' | 'layout' | 'retouch')[],
  openaiApiKey?: string
): Promise<Partial<WorldModelResult>> {
  const result: Partial<WorldModelResult> = {};

  if (steps.includes('extract')) {
    result.extractedData = await extractAllData(imageBuffer, openaiApiKey);
  }

  if (steps.includes('collect') && result.extractedData) {
    // collectAllData는 DesignElements를 반환하므로 별도 저장
    await collectAllData(result.extractedData, openaiApiKey);
  }

  if (steps.includes('process') && result.extractedData) {
    const processed = await processImage(imageBuffer, result.extractedData);
    result.processedImage = `data:image/png;base64,${processed.toString('base64')}`;
  }

  if (steps.includes('retouch') && result.extractedData) {
    const retouched = await autoRetouch(imageBuffer, result.extractedData);
    result.retouchedImage = `data:image/png;base64,${retouched.toString('base64')}`;
  }

  return result;
}

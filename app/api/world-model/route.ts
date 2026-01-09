import { NextRequest, NextResponse } from 'next/server';
import { runWorldModelPipeline } from '@/lib/worldModel/pipeline';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const imageFile = formData.get('image') as File;
    const options = formData.get('options') as string;

    if (!imageFile) {
      return NextResponse.json(
        { error: '이미지 파일을 제공해주세요.' },
        { status: 400 }
      );
    }

    // File을 Buffer로 변환
    const arrayBuffer = await imageFile.arrayBuffer();
    const imageBuffer = Buffer.from(arrayBuffer);

    // 옵션 파싱
    let pipelineOptions = {};
    if (options) {
      try {
        pipelineOptions = JSON.parse(options);
      } catch (error) {
        console.warn('옵션 파싱 실패, 기본값 사용:', error);
      }
    }

    // OpenAI API 키 가져오기
    const openaiApiKey = process.env.OPENAI_API_KEY;

    // 파이프라인 실행
    const result = await runWorldModelPipeline(
      imageBuffer,
      openaiApiKey,
      pipelineOptions
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error('월드 모델 파이프라인 오류:', error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : '월드 모델 처리 중 오류가 발생했습니다.',
      },
      { status: 500 }
    );
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};

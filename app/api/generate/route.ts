import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: '유효한 프롬프트를 입력해주세요.' },
        { status: 400 }
      );
    }

    // OpenAI API 사용
    if (process.env.OPENAI_API_KEY) {
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });

      const response = await openai.images.generate({
        model: "dall-e-3",
        prompt: prompt,
        n: 1,
        size: "1024x1024",
        quality: "standard",
      });

      const imageUrl = response?.data?.[0]?.url;

      if (!imageUrl) {
        throw new Error('이미지 URL을 받지 못했습니다.');
      }

      return NextResponse.json({ imageUrl });
    }

    // Hugging Face API 사용 (무료 대안)
    else if (process.env.HUGGINGFACE_API_KEY) {
      const hfResponse = await fetch(
        "https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0",
        {
          headers: {
            Authorization: `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
            "Content-Type": "application/json",
          },
          method: "POST",
          body: JSON.stringify({ inputs: prompt }),
        }
      );

      if (!hfResponse.ok) {
        const error = await hfResponse.text();
        throw new Error(`Hugging Face API 오류: ${error}`);
      }

      const blob = await hfResponse.blob();

      // Blob을 Base64로 변환
      const buffer = await blob.arrayBuffer();
      const base64 = Buffer.from(buffer).toString('base64');
      const imageUrl = `data:image/png;base64,${base64}`;

      return NextResponse.json({ imageUrl });
    }

    // API 키가 없는 경우
    else {
      return NextResponse.json(
        {
          error: 'API 키가 설정되지 않았습니다. OPENAI_API_KEY 또는 HUGGINGFACE_API_KEY를 .env 파일에 추가해주세요.'
        },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('이미지 생성 오류:', error);

    return NextResponse.json(
      {
        error: error instanceof Error
          ? error.message
          : '이미지 생성 중 오류가 발생했습니다.'
      },
      { status: 500 }
    );
  }
}

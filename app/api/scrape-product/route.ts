import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { error: '유효한 URL을 입력해주세요.' },
        { status: 400 }
      );
    }

    // URL 유효성 검사
    let validUrl: URL;
    try {
      validUrl = new URL(url);
    } catch (error) {
      return NextResponse.json(
        { error: 'URL 형식이 올바르지 않습니다.' },
        { status: 400 }
      );
    }

    // 웹 페이지 가져오기
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: '페이지를 불러올 수 없습니다.' },
        { status: 400 }
      );
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // 이미지 수집
    const images: Array<{ url: string; alt: string; }> = [];
    const seenUrls = new Set<string>();

    $('img').each((_, element) => {
      const imgElement = $(element);
      let imgUrl = imgElement.attr('src') || imgElement.attr('data-src') || imgElement.attr('data-lazy-src');
      const alt = imgElement.attr('alt') || '';

      if (!imgUrl) return;

      // 상대 URL을 절대 URL로 변환
      try {
        if (imgUrl.startsWith('//')) {
          imgUrl = validUrl.protocol + imgUrl;
        } else if (imgUrl.startsWith('/')) {
          imgUrl = validUrl.origin + imgUrl;
        } else if (!imgUrl.startsWith('http')) {
          imgUrl = new URL(imgUrl, validUrl.origin).href;
        }

        // 중복 제거 및 최소 크기 필터
        if (!seenUrls.has(imgUrl) && !imgUrl.includes('icon') && !imgUrl.includes('logo')) {
          seenUrls.add(imgUrl);
          images.push({ url: imgUrl, alt });
        }
      } catch (error) {
        // 잘못된 URL은 무시
      }
    });

    // Open Graph 이미지도 수집
    const ogImage = $('meta[property="og:image"]').attr('content');
    if (ogImage) {
      let ogImageUrl = ogImage;
      try {
        if (ogImageUrl.startsWith('//')) {
          ogImageUrl = validUrl.protocol + ogImageUrl;
        } else if (ogImageUrl.startsWith('/')) {
          ogImageUrl = validUrl.origin + ogImageUrl;
        }

        if (!seenUrls.has(ogImageUrl)) {
          seenUrls.add(ogImageUrl);
          images.unshift({ url: ogImageUrl, alt: 'Open Graph Image' });
        }
      } catch (error) {
        // 무시
      }
    }

    return NextResponse.json({
      images,
      total: images.length
    });

  } catch (error) {
    console.error('이미지 수집 오류:', error);

    return NextResponse.json(
      {
        error: error instanceof Error
          ? error.message
          : '이미지 수집 중 오류가 발생했습니다.'
      },
      { status: 500 }
    );
  }
}

# 🎨 AI 이미지 생성기

텍스트 프롬프트를 입력하면 AI가 이미지를 생성해주는 웹 애플리케이션입니다.

## ✨ 주요 기능

- 🤖 AI 기반 이미지 생성 (DALL-E 3 또는 Stable Diffusion)
- 🎨 직관적이고 아름다운 사용자 인터페이스
- 📱 반응형 디자인 (모바일, 태블릿, 데스크톱 지원)
- 🌙 다크 모드 지원
- 💾 생성된 이미지 다운로드 기능
- ⚡ 실시간 로딩 상태 표시

## 🚀 시작하기

### 필수 요구사항

- Node.js 18.0 이상
- npm 또는 yarn
- OpenAI API 키 또는 Hugging Face API 키

### 설치 방법

1. 저장소 클론 또는 다운로드

2. 의존성 설치:
```bash
npm install
```

3. 환경 변수 설정:
```bash
cp .env.example .env
```

4. `.env` 파일을 열고 API 키를 입력:

**옵션 1: OpenAI (DALL-E 3) - 고품질, 유료**
```env
OPENAI_API_KEY=your_openai_api_key_here
```
- [OpenAI API Keys](https://platform.openai.com/api-keys)에서 발급

**옵션 2: Hugging Face (Stable Diffusion) - 무료**
```env
HUGGINGFACE_API_KEY=your_huggingface_api_key_here
```
- [Hugging Face Tokens](https://huggingface.co/settings/tokens)에서 발급

5. 개발 서버 실행:
```bash
npm run dev
```

6. 브라우저에서 [http://localhost:3000](http://localhost:3000) 열기

## 📖 사용 방법

1. 텍스트 입력란에 원하는 이미지를 설명하는 프롬프트를 입력합니다
   - 예: "해질녘 바다 위를 나는 용, 디지털 아트 스타일"
   - 예: "미래 도시의 네온 불빛, 사이버펑크 스타일"

2. "이미지 생성" 버튼을 클릭하거나 Enter 키를 누릅니다

3. AI가 이미지를 생성할 때까지 기다립니다 (보통 10-30초)

4. 생성된 이미지를 확인하고 "이미지 다운로드" 버튼으로 저장합니다

## 🛠️ 기술 스택

- **프레임워크**: Next.js 14 (App Router)
- **언어**: TypeScript
- **스타일링**: Tailwind CSS
- **AI API**:
  - OpenAI DALL-E 3
  - Hugging Face Stable Diffusion XL
- **이미지 처리**: Next.js Image

## 📁 프로젝트 구조

```
promode/
├── app/
│   ├── api/
│   │   └── generate/
│   │       └── route.ts        # 이미지 생성 API 엔드포인트
│   ├── globals.css             # 전역 스타일
│   ├── layout.tsx              # 루트 레이아웃
│   └── page.tsx                # 메인 페이지
├── public/                     # 정적 파일
├── .env.example                # 환경 변수 예제
├── next.config.js              # Next.js 설정
├── package.json                # 프로젝트 의존성
├── tailwind.config.ts          # Tailwind CSS 설정
└── tsconfig.json               # TypeScript 설정
```

## 🎯 API 엔드포인트

### POST /api/generate

이미지 생성 요청

**요청 본문:**
```json
{
  "prompt": "이미지를 설명하는 텍스트"
}
```

**응답:**
```json
{
  "imageUrl": "https://... 또는 data:image/png;base64,..."
}
```

**에러 응답:**
```json
{
  "error": "에러 메시지"
}
```

## 🔧 빌드 및 배포

### 프로덕션 빌드

```bash
npm run build
npm start
```

### Vercel에 배포

1. [Vercel](https://vercel.com)에 프로젝트 임포트
2. 환경 변수 설정 (OPENAI_API_KEY 또는 HUGGINGFACE_API_KEY)
3. 자동 배포

## 💡 팁

- **더 나은 결과를 위한 프롬프트 작성법:**
  - 구체적으로 설명하기: "밤하늘의 별" → "맑은 밤하늘에 가득한 별들, 은하수, 실제 사진 스타일"
  - 스타일 명시하기: "디지털 아트", "유화", "사실적인", "애니메이션 스타일" 등
  - 조명 설명하기: "따뜻한 조명", "네온 불빛", "자연광" 등

- **API 사용량 관리:**
  - OpenAI DALL-E 3: 이미지당 약 $0.04
  - Hugging Face: 무료지만 속도 제한 있음

## 🤝 기여

이슈와 풀 리퀘스트를 환영합니다!

## 📄 라이선스

MIT License

## 🙋‍♂️ 문의

문제가 발생하거나 질문이 있으시면 이슈를 생성해주세요.

'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

interface PipelineStep {
  step: number;
  name: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  result?: any;
  error?: string;
  timestamp: number;
}

interface WorldModelResult {
  originalImage: string;
  extractedData: any;
  processedImage: string;
  layoutImage: string;
  retouchedImage: string;
  finalImage: string;
  steps: PipelineStep[];
  metadata: {
    totalProcessingTime: number;
    createdAt: string;
  };
}

export default function WorldModelPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<WorldModelResult | null>(null);
  const [currentView, setCurrentView] = useState<'original' | 'processed' | 'layout' | 'retouched' | 'final'>('final');

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('이미지 파일만 업로드 가능합니다.');
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError('');
    setResult(null);
  };

  const processImage = async () => {
    if (!selectedFile) {
      setError('이미지를 먼저 선택해주세요.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append(
        'options',
        JSON.stringify({
          addPadding: true,
          paddingMultiplier: 1.5,
          addGradient: false,
          addVignette: true,
        })
      );

      const response = await fetch('/api/world-model', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '처리에 실패했습니다.');
      }

      setResult(data);
      setCurrentView('final');
    } catch (err) {
      setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return '✓';
      case 'processing':
        return '⟳';
      case 'error':
        return '✗';
      default:
        return '○';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-500';
      case 'processing':
        return 'text-blue-500 animate-spin';
      case 'error':
        return 'text-red-500';
      default:
        return 'text-gray-400';
    }
  };

  const getCurrentImage = () => {
    if (!result) return '';
    switch (currentView) {
      case 'original':
        return result.originalImage;
      case 'processed':
        return result.processedImage;
      case 'layout':
        return result.layoutImage;
      case 'retouched':
        return result.retouchedImage;
      case 'final':
        return result.finalImage;
      default:
        return result.finalImage;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* 헤더 */}
          <div className="text-center mb-8">
            <Link
              href="/"
              className="inline-flex items-center text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 mb-4"
            >
              <svg
                className="w-5 h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              홈으로 돌아가기
            </Link>
            <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              월드 모델 디자인 시스템
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              AI가 이미지를 분석하고 단계별로 디자인을 최적화합니다
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 왼쪽: 입력 영역 */}
            <div className="lg:col-span-1">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 sticky top-4">
                <h2 className="text-xl font-semibold mb-4 text-gray-800 dark:text-white">
                  이미지 업로드
                </h2>

                <div className="mb-4">
                  <label
                    htmlFor="file-upload"
                    className="block w-full cursor-pointer border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center hover:border-indigo-500 dark:hover:border-indigo-400 transition-colors"
                  >
                    {previewUrl ? (
                      <div className="relative aspect-square w-full">
                        <Image
                          src={previewUrl}
                          alt="Preview"
                          fill
                          className="object-contain rounded"
                          unoptimized
                        />
                      </div>
                    ) : (
                      <div>
                        <svg
                          className="mx-auto h-12 w-12 text-gray-400"
                          stroke="currentColor"
                          fill="none"
                          viewBox="0 0 48 48"
                        >
                          <path
                            d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                          클릭하여 이미지 선택
                        </p>
                      </div>
                    )}
                    <input
                      id="file-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                      disabled={loading}
                    />
                  </label>
                </div>

                <button
                  onClick={processImage}
                  disabled={loading || !selectedFile}
                  className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-3 px-6 rounded-lg font-medium hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {loading ? (
                    <span className="flex items-center justify-center">
                      <svg
                        className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      처리 중...
                    </span>
                  ) : (
                    '디자인 생성 시작'
                  )}
                </button>

                {error && (
                  <div className="mt-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}

                {/* 처리 단계 */}
                {result && (
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-white">
                      처리 단계
                    </h3>
                    <div className="space-y-2">
                      {result.steps.map((step) => (
                        <div
                          key={step.step}
                          className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                        >
                          <span
                            className={`text-xl ${getStatusColor(step.status)}`}
                          >
                            {getStatusIcon(step.status)}
                          </span>
                          <div className="flex-1">
                            <div className="text-sm font-medium text-gray-800 dark:text-white">
                              {step.step}. {step.name}
                            </div>
                            {step.error && (
                              <div className="text-xs text-red-500 mt-1">
                                {step.error}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {result.metadata && (
                      <div className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                        처리 시간: {(result.metadata.totalProcessingTime / 1000).toFixed(2)}초
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 오른쪽: 결과 표시 영역 */}
            <div className="lg:col-span-2">
              {result && (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
                  <h2 className="text-xl font-semibold mb-4 text-gray-800 dark:text-white">
                    결과물
                  </h2>

                  {/* 뷰 선택 버튼 */}
                  <div className="flex flex-wrap gap-2 mb-6">
                    {[
                      { key: 'original', label: '원본' },
                      { key: 'processed', label: '가공처리' },
                      { key: 'layout', label: '레이아웃' },
                      { key: 'retouched', label: '리터치' },
                      { key: 'final', label: '최종' },
                    ].map(({ key, label }) => (
                      <button
                        key={key}
                        onClick={() => setCurrentView(key as any)}
                        className={`px-4 py-2 rounded-lg font-medium transition-all ${
                          currentView === key
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* 이미지 표시 */}
                  <div className="relative aspect-video w-full bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden">
                    <Image
                      src={getCurrentImage()}
                      alt={`${currentView} view`}
                      fill
                      className="object-contain"
                      unoptimized
                    />
                  </div>

                  {/* 추출된 데이터 표시 */}
                  {result.extractedData && (
                    <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                        <h3 className="font-semibold text-gray-800 dark:text-white mb-2">
                          분위기 분석
                        </h3>
                        <div className="text-sm space-y-1 text-gray-600 dark:text-gray-400">
                          <p>무드: {result.extractedData.mood.mood}</p>
                          <p>에너지: {result.extractedData.mood.energy}</p>
                          <p>스타일: {result.extractedData.mood.style}</p>
                        </div>
                      </div>

                      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                        <h3 className="font-semibold text-gray-800 dark:text-white mb-2">
                          색상 분석
                        </h3>
                        <div className="text-sm space-y-1 text-gray-600 dark:text-gray-400">
                          <p>색온도: {result.extractedData.colors.temperature}</p>
                          <p>
                            밝기: {(result.extractedData.colors.brightness * 100).toFixed(0)}%
                          </p>
                          <div className="flex gap-2 mt-2">
                            {result.extractedData.colors.dominant.slice(0, 5).map((color: string, idx: number) => (
                              <div
                                key={idx}
                                className="w-8 h-8 rounded border border-gray-300 dark:border-gray-600"
                                style={{ backgroundColor: color }}
                                title={color}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 다운로드 버튼 */}
                  <button
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = getCurrentImage();
                      link.download = `world-model-${currentView}-${Date.now()}.png`;
                      link.click();
                    }}
                    className="w-full mt-6 bg-green-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-green-700 transition-all duration-200"
                  >
                    현재 이미지 다운로드
                  </button>
                </div>
              )}

              {!result && !loading && (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-12 text-center">
                  <svg
                    className="mx-auto h-24 w-24 text-gray-400 mb-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  <p className="text-gray-500 dark:text-gray-400">
                    이미지를 업로드하고 처리를 시작하세요
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

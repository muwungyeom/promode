// 월드 모델 디자인 시스템 타입 정의

export interface ImageMetadata {
  width: number;
  height: number;
  format: string;
  space: string;
  channels: number;
  hasAlpha: boolean;
}

export interface ColorInfo {
  dominant: string[];
  palette: string[];
  brightness: number;
  contrast: number;
  temperature: 'warm' | 'cool' | 'neutral';
}

export interface LayoutInfo {
  padding: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  contentArea: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  aspectRatio: number;
}

export interface MoodAnalysis {
  mood: string;
  energy: 'high' | 'medium' | 'low';
  style: string;
  keywords: string[];
}

export interface ExtractedData {
  metadata: ImageMetadata;
  colors: ColorInfo;
  layout: LayoutInfo;
  mood: MoodAnalysis;
  objects?: string[];
  timestamp: number;
}

export interface DesignElements {
  text?: {
    content: string;
    position: { x: number; y: number };
    fontSize: number;
    fontFamily: string;
    color: string;
    align: 'left' | 'center' | 'right';
  }[];
  buttons?: {
    label: string;
    position: { x: number; y: number };
    width: number;
    height: number;
    backgroundColor: string;
    textColor: string;
    borderRadius: number;
  }[];
}

export interface RetouchSettings {
  brightness: number;
  contrast: number;
  saturation: number;
  sharpness: number;
  warmth: number;
}

export interface PipelineStep {
  step: number;
  name: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  result?: any;
  error?: string;
  timestamp: number;
}

export interface WorldModelResult {
  originalImage: string;
  extractedData: ExtractedData;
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

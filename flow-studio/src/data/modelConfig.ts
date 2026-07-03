// 精简 modelConfig —— 从 Flow projectInitialData 响应提取
// 完整版在 flow-ref-projectInitialData.network-response

export type MediaType = 'image' | 'video';
export type VideoMode = 'frames' | 'ingredients' | 'first-last';

export interface VideoModel {
  id: string;
  name: string;
  badge?: string;
  durations: number[];
  // INTERMEDIATE tier 的 credit（用户当前 tier）
  creditsPerDuration: Record<number, number>;
  hasAudio: boolean;
}

export const videoModels: VideoModel[] = [
  {
    id: 'abra',
    name: 'Omni Flash',
    badge: '最新',
    durations: [4, 6, 8, 10],
    creditsPerDuration: { 4: 7, 6: 10, 8: 12, 10: 15 },
    hasAudio: true,
  },
  {
    id: 'veo_3_1_lite',
    name: 'Veo 3.1 Lite',
    durations: [4, 6, 8],
    creditsPerDuration: { 4: 5, 6: 5, 8: 10 },
    hasAudio: true,
  },
  {
    id: 'veo_3_1_fast',
    name: 'Veo 3.1 Fast',
    durations: [4, 6, 8],
    creditsPerDuration: { 4: 10, 6: 10, 8: 20 },
    hasAudio: true,
  },
  {
    id: 'veo_3_1_quality',
    name: 'Veo 3.1 Quality',
    badge: '100 credits',
    durations: [4, 6, 8],
    creditsPerDuration: { 4: 100, 6: 100, 8: 100 },
    hasAudio: true,
  },
];

export interface ImageModel {
  id: string;
  name: string;
  badge?: string;
}

export const imageModels: ImageModel[] = [
  { id: 'nano_banana_pro', name: 'Nano Banana Pro', badge: 'Pro' },
  { id: 'narwhal_display', name: 'Nano Banana 2' },
  { id: 'harbor_seal', name: 'Nano Banana 2 Lite', badge: '默认' },
];

export const imageAspectRatios = ['1:1', '9:16', '3:4', '4:3', '16:9'];
export const videoAspectRatios = ['16:9', '9:16'];
export const counts = [1, 2, 3, 4];

export const aspectIcon: Record<string, string> = {
  '16:9': 'crop_16_9',
  '9:16': 'crop_9_16',
  '1:1': 'crop_square',
  '4:3': 'crop_landscape',
  '3:4': 'crop_portrait',
};

export function formatCount(c: number): string {
  return c === 1 ? '1x' : `x${c}`;
}

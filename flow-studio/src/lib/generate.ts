import type { MediaItem } from '../store/mediaStore';
import type { VideoMode } from '../data/modelConfig';

export interface GenSettings {
  mediaType: 'image' | 'video';
  videoMode: VideoMode;
  videoModelId: string;
  imageModelId: string;
  aspect: string;
  count: number;
  duration: number;
  startImage?: string | null;
  endImage?: string | null;
  referenceImages?: string[];
}

type UpdateFn = (id: string, patch: Partial<MediaItem>) => void;

/** UUID（兼容非 secure context —— HTTP 部署下 crypto.randomUUID 不可用） */
export function uuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function createItems(prompt: string, settings: GenSettings): MediaItem[] {
  return Array.from({ length: settings.count }, () => ({
    id: uuid(),
    prompt,
    status: 'queued' as const,
    progress: 0,
    model: settings.mediaType === 'video' ? settings.videoModelId : settings.imageModelId,
    aspect: settings.aspect,
    duration: settings.duration,
    mediaType: settings.mediaType,
    createdAt: Date.now(),
  }));
}

/* Flow modelKey → flow2api model ID */
function toFlow2apiModel(settings: GenSettings): string {
  if (settings.mediaType === 'image') {
    const orient =
      ({ '1:1': 'square', '16:9': 'landscape', '9:16': 'portrait', '4:3': 'four-three', '3:4': 'three-four' } as const)[
        settings.aspect as '1:1'
      ] || 'landscape';
    switch (settings.imageModelId) {
      case 'nano_banana_pro':
        return `gemini-3.0-pro-image-${orient}`;
      default:
        return `gemini-3.1-flash-image-${orient}`;
    }
  }
  const orient = settings.aspect === '9:16' ? 'portrait' : 'landscape';
  const hasRefs = (settings.referenceImages?.length ?? 0) > 0;

  // 首尾帧 → i2v_s_fast_*_fl（Omni 无首尾帧模型，退回 Veo）
  // 注意：landscape 的 i2v_fl 省略 orient 后缀（和 ultra 一致）
  if (settings.videoMode === 'first-last') {
    if (settings.videoModelId === 'veo_3_1_quality') {
      return orient === 'portrait'
        ? 'veo_3_1_i2v_s_fast_portrait_ultra_fl'
        : 'veo_3_1_i2v_s_fast_ultra_fl';
    }
    return orient === 'portrait'
      ? 'veo_3_1_i2v_s_fast_portrait_fl'
      : 'veo_3_1_i2v_s_fast_fl';
  }
  // Ingredients 多图参考 → Omni 用 omni，Veo 用 r2v_fast
  if (settings.videoMode === 'ingredients' && hasRefs) {
    if (settings.videoModelId === 'abra') {
      return orient === 'portrait' ? 'omni_portrait' : 'omni';
    }
    const ultra = settings.videoModelId === 'veo_3_1_quality' ? '_ultra' : '';
    return `veo_3_1_r2v_fast_${orient}${ultra}_${settings.duration}s`;
  }
  // 默认 t2v
  switch (settings.videoModelId) {
    case 'veo_3_1_quality':
      return `veo_3_1_t2v_${orient}`;
    case 'veo_3_1_lite':
      return `veo_3_1_t2v_lite_${orient}`;
    case 'veo_3_1_fast':
    case 'abra':
    default:
      return `veo_3_1_t2v_fast_${orient}`;
  }
}

/* ============ 真实生成：POST /studio-api/generate (SSE) ============ */
export async function generateReal(
  prompt: string,
  settings: GenSettings,
  onCreate: (items: MediaItem[]) => void,
  onUpdate: UpdateFn,
) {
  const items = createItems(prompt, settings);
  onCreate(items);
  items.forEach((item) => generateOne(item, prompt, settings, onUpdate));
}

async function generateOne(
  item: MediaItem,
  prompt: string,
  settings: GenSettings,
  onUpdate: UpdateFn,
) {
  onUpdate(item.id, { status: 'generating', progress: 0 });
  let gotResult = false;
  try {
    const body: Record<string, unknown> = {
      prompt,
      model: toFlow2apiModel(settings),
      aspectRatio: settings.aspect,
      duration: `${settings.duration}s`,
      mediaType: settings.mediaType,
    };
    // 首尾帧
    if (settings.videoMode === 'first-last') {
      if (settings.startImage) body.startImage = settings.startImage;
      if (settings.endImage) body.endImage = settings.endImage;
    }
    // 多图参考（r2v）
    if (settings.videoMode === 'ingredients' && settings.referenceImages?.length) {
      body.images = settings.referenceImages;
    }
    const res = await fetch('/studio-api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status} ${txt.slice(0, 120)}`);
    }
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const events = buf.split('\n\n');
      buf = events.pop() || '';
      for (const evt of events) {
        const lines = evt.split('\n');
        const evType = lines.find((l) => l.startsWith('event:'))?.slice(6).trim();
        const dataLine = lines.find((l) => l.startsWith('data:'));
        let data: any = {};
        if (dataLine) {
          try {
            data = JSON.parse(dataLine.slice(5).trim());
          } catch {
            data = { message: dataLine.slice(5).trim() };
          }
        }
        if (evType === 'progress' || evType === 'status') {
          if (data.progress !== undefined) onUpdate(item.id, { progress: data.progress });
        } else if (evType === 'result') {
          gotResult = true;
          const patch: Partial<MediaItem> = { status: 'success', progress: 100 };
          if (data.videoUrl) patch.videoUrl = data.videoUrl;
          if (data.imageUrl) patch.imageUrl = data.imageUrl;
          onUpdate(item.id, patch);
        } else if (evType === 'error') {
          onUpdate(item.id, { status: 'failed', error: data.message || '生成失败' });
        } else if (evType === 'done') {
          if (data.completed === false && !gotResult) {
            onUpdate(item.id, {
              status: 'failed',
              error: '上游未返回视频（后端 token/reCAPTCHA 可能过期）',
            });
          }
        }
      }
    }
  } catch (e: any) {
    onUpdate(item.id, { status: 'failed', error: e.message || '请求失败' });
  }
}

/* ============ Mock ============ */
export function generateMock(
  prompt: string,
  settings: GenSettings,
  onCreate: (items: MediaItem[]) => void,
  onUpdate: UpdateFn,
) {
  const items = createItems(prompt, settings);
  onCreate(items);
  const placeholders = [
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  ];
  items.forEach((item, idx) => {
    setTimeout(() => {
      onUpdate(item.id, { status: 'generating', progress: 5 });
      const start = Date.now();
      const totalMs = 6000 + Math.random() * 4000;
      const tick = setInterval(() => {
        const pct = Math.min(100, Math.round(((Date.now() - start) / totalMs) * 100));
        onUpdate(item.id, { progress: pct });
        if (pct >= 100) {
          clearInterval(tick);
          if (Math.random() > 0.15) {
            onUpdate(item.id, { status: 'success', videoUrl: placeholders[idx % placeholders.length] });
          } else {
            onUpdate(item.id, { status: 'failed', error: '生成失败（mock）' });
          }
        }
      }, 300);
    }, idx * 500);
  });
}

export const generate = import.meta.env.VITE_USE_MOCK === 'true' ? generateMock : generateReal;

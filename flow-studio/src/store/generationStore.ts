import { create } from 'zustand';
import type { MediaType, VideoMode } from '../data/modelConfig';
import { videoModels, imageModels } from '../data/modelConfig';

interface GenState {
  mediaType: MediaType;
  videoMode: VideoMode;
  videoModelId: string;
  imageModelId: string;
  aspect: string;
  count: number;
  duration: number;
  // 首尾帧（first-last 模式）
  startImage: string | null;
  endImage: string | null;
  // 多图参考（ingredients/r2v 模式，最多 7）
  referenceImages: string[];
  setMediaType: (t: MediaType) => void;
  setVideoMode: (m: VideoMode) => void;
  setVideoModel: (id: string) => void;
  setImageModel: (id: string) => void;
  setAspect: (a: string) => void;
  setCount: (c: number) => void;
  setDuration: (d: number) => void;
  setStartImage: (d: string | null) => void;
  setEndImage: (d: string | null) => void;
  addReferenceImage: (d: string) => void;
  removeReferenceImage: (i: number) => void;
  clearReferences: () => void;
}

const defaultVideo = videoModels[0];
const defaultImage = imageModels[2];

export const MAX_REFERENCE_IMAGES = 7;

export const useGenStore = create<GenState>((set) => ({
  mediaType: 'video',
  videoMode: 'ingredients',
  videoModelId: defaultVideo.id,
  imageModelId: defaultImage.id,
  aspect: '16:9',
  count: 2,
  duration: 8,
  startImage: null,
  endImage: null,
  referenceImages: [],
  setMediaType: (t) => set({ mediaType: t, aspect: t === 'video' ? '16:9' : '1:1' }),
  setVideoMode: (m) => set({ videoMode: m }),
  setVideoModel: (id) => set({ videoModelId: id }),
  setImageModel: (id) => set({ imageModelId: id }),
  setAspect: (a) => set({ aspect: a }),
  setCount: (c) => set({ count: c }),
  setDuration: (d) => set({ duration: d }),
  setStartImage: (d) => set({ startImage: d }),
  setEndImage: (d) => set({ endImage: d }),
  addReferenceImage: (d) =>
    set((s) =>
      s.referenceImages.length >= MAX_REFERENCE_IMAGES
        ? s
        : { referenceImages: [...s.referenceImages, d] },
    ),
  removeReferenceImage: (i) =>
    set((s) => ({ referenceImages: s.referenceImages.filter((_, idx) => idx !== i) })),
  clearReferences: () => set({ referenceImages: [] }),
}));

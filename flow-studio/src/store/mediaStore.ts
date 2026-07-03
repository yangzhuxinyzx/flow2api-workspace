import { create } from 'zustand';

export type MediaStatus = 'queued' | 'generating' | 'success' | 'failed';

export interface MediaItem {
  id: string;
  prompt: string;
  status: MediaStatus;
  progress: number;
  videoUrl?: string;
  imageUrl?: string;
  posterUrl?: string;
  model: string;
  aspect: string;
  duration: number;
  mediaType: 'image' | 'video';
  error?: string;
  createdAt: number;
}

interface MediaState {
  items: MediaItem[];
  trash: MediaItem[];
  addItems: (items: MediaItem[]) => void;
  updateItem: (id: string, patch: Partial<MediaItem>) => void;
  removeItem: (id: string) => void;
  restoreItem: (id: string) => void;
  deleteForever: (id: string) => void;
  clear: () => void;
}

export const useMediaStore = create<MediaState>((set) => ({
  items: [],
  trash: [],
  addItems: (items) => set((s) => ({ items: [...items, ...s.items] })),
  updateItem: (id, patch) =>
    set((s) => ({
      items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    })),
  removeItem: (id) =>
    set((s) => {
      const item = s.items.find((i) => i.id === id);
      if (!item) return s;
      return {
        items: s.items.filter((i) => i.id !== id),
        trash: [item, ...s.trash],
      };
    }),
  restoreItem: (id) =>
    set((s) => {
      const item = s.trash.find((i) => i.id === id);
      if (!item) return s;
      return {
        trash: s.trash.filter((i) => i.id !== id),
        items: [item, ...s.items],
      };
    }),
  deleteForever: (id) =>
    set((s) => ({ trash: s.trash.filter((i) => i.id !== id) })),
  clear: () => set({ items: [] }),
}));

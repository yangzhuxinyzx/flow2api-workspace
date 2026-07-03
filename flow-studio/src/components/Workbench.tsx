import { useState, useMemo, useCallback } from 'react';
import styled from 'styled-components';
import { colors, fonts, fontSize, radius, transition, space } from '../styles/tokens';
import ModelPicker from './ModelPicker';
import MediaTile from './MediaTile';
import ToolsMarket from './ToolsMarket';
import AddMedia from './AddMedia';
import FrameUploader from './FrameUploader';
import ReferenceUploader from './ReferenceUploader';
import { useMediaStore } from '../store/mediaStore';
import { useGenStore } from '../store/generationStore';
import { generate, uuid } from '../lib/generate';
import type { MediaItem } from '../store/mediaStore';

/* ---------- shared Icon ---------- */
const Icon = ({
  name,
  ...rest
}: {
  name: string;
} & React.HTMLAttributes<HTMLSpanElement>) => (
  <span className="material-symbols-rounded" {...rest}>
    {name}
  </span>
);

const IconBtn = styled.button`
  width: 40px;
  height: 40px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: ${radius.capsule};
  color: ${colors.textSecondary};
  transition: ${transition.state};
  &:hover {
    background: ${colors.surface.a10};
    color: ${colors.textPrimary};
  }
`;

/* ---------- layout ---------- */
const Shell = styled.div`
  display: grid;
  grid-template-rows: 56px 1fr auto;
  height: 100vh;
  background: ${colors.bg};
`;

/* ---------- Topbar ---------- */
const Topbar = styled.header`
  display: flex;
  align-items: center;
  gap: ${space.sm};
  padding: 0 ${space.lg};
  border-bottom: 1px solid ${colors.surface.a10};
`;
const ProjectName = styled.input`
  font-family: ${fonts.display};
  font-size: ${fontSize.md};
  color: ${colors.textPrimary};
  padding: 6px 12px;
  border-radius: ${radius.sm};
  transition: ${transition.state};
  &:hover { background: ${colors.surface.a5}; }
  &:focus { background: ${colors.surface.a10}; }
`;
const Spacer = styled.div`flex: 1;`;
const SearchBox = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  background: ${colors.surface.a10};
  border-radius: ${radius.capsule};
  padding: 7px 14px;
  width: 260px;
  color: ${colors.textSecondary};
  transition: ${transition.state};
  &:focus-within {
    background: ${colors.surface.a15};
    color: ${colors.textPrimary};
  }
  input { flex: 1; }
`;
const Avatar = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4285f4, #9b72cb);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
`;

/* ---------- Main ---------- */
const Main = styled.div`
  display: flex;
  min-height: 0;
`;
const Sidebar = styled.nav<{ $collapsed?: boolean }>`
  width: ${(p) => (p.$collapsed ? '56px' : '80px')};
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 0;
  gap: 4px;
  border-right: 1px solid ${colors.surface.a10};
  transition: width 0.2s ease;
`;
const NavTab = styled.button<{ $active?: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 64px;
  height: 56px;
  border-radius: ${radius.md};
  color: ${(p) => (p.$active ? colors.textPrimary : colors.textSecondary)};
  background: ${(p) => (p.$active ? colors.surface.a15 : 'transparent')};
  transition: ${transition.state};
  &:hover {
    background: ${colors.surface.a10};
    color: ${colors.textPrimary};
  }
  .label {
    font-size: ${fontSize.xs};
    font-family: ${fonts.text};
  }
  .badge {
    position: absolute;
    top: 6px;
    right: 10px;
    font-size: 9px;
    background: ${colors.surface.a25};
    border-radius: ${radius.capsule};
    padding: 1px 5px;
    color: ${colors.textPrimary};
  }
`;

const Canvas = styled.main`
  flex: 1;
  min-width: 0;
  position: relative;
  overflow: auto;
  display: flex;
  flex-direction: column;
`;

/* ---------- empty states ---------- */
const EmptyState = styled.div`
  margin: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  color: ${colors.textSecondary};
  text-align: center;
  .flower {
    font-size: 80px;
    filter: grayscale(0.2);
    opacity: 0.7;
  }
  .hint {
    font-size: ${fontSize.sm};
    max-width: 320px;
    line-height: 1.5;
  }
`;

const TileGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
  padding: 24px;
  align-content: start;
`;

/* ---------- Composer ---------- */
const ComposerWrap = styled.footer`
  padding: 8px 24px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;
const PromptBox = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 8px;
  background: ${colors.card};
  border: 1px solid ${colors.surface.a10};
  border-radius: ${radius.xl};
  padding: 14px 16px;
  min-height: 56px;
  transition: ${transition.state};
  &:focus-within {
    border-color: ${colors.surface.a25};
    background: ${colors.cardRaised};
  }
`;
const PromptInput = styled.textarea`
  flex: 1;
  resize: none;
  border: none;
  outline: none;
  background: transparent;
  color: ${colors.textPrimary};
  font-family: ${fonts.text};
  font-size: ${fontSize.md};
  line-height: 1.5;
  &::placeholder { color: ${colors.textSecondary}; }
`;
const ComposerBar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;
const Chip = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: ${radius.chip};
  background: ${colors.surface.a5};
  color: ${colors.textSecondary};
  font-size: ${fontSize.xs};
  font-weight: 500;
  transition: ${transition.state};
  &:hover {
    background: ${colors.surface.a15};
    color: ${colors.textPrimary};
  }
`;
const CreateBtn = styled.button`
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 18px;
  border-radius: ${radius.capsule};
  background: ${colors.textPrimary};
  color: ${colors.bg};
  font-size: ${fontSize.sm};
  font-weight: 600;
  transition: ${transition.hover};
  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
  &:not(:disabled):hover {
    transform: scale(1.03);
  }
`;

/* ---------- toast ---------- */
const Toast = styled.div`
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: ${colors.cardRaised};
  border: 1px solid ${colors.surface.a15};
  border-radius: ${radius.md};
  padding: 10px 18px;
  font-size: ${fontSize.sm};
  color: ${colors.textPrimary};
  backdrop-filter: blur(20px);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.5);
  z-index: 200;
  animation: toast-in 0.3s ease-out;
  @keyframes toast-in {
    from { opacity: 0; transform: translate(-50%, 20px); }
    to { opacity: 1; transform: translate(-50%, 0); }
  }
`;

/* ---------- tabs config ---------- */
type TabId = 'all' | 'char' | 'scene' | 'tools' | 'trash';
const TABS: { id: TabId; icon: string; label: string }[] = [
  { id: 'all', icon: 'dashboard', label: 'All Media' },
  { id: 'char', icon: 'accessibility_new', label: 'Characters' },
  { id: 'scene', icon: 'movie', label: 'Scenes' },
  { id: 'tools', icon: 'apps', label: 'Tools' },
  { id: 'trash', icon: 'delete', label: 'Trash' },
];

/* ---------- component ---------- */
export default function Workbench({ onBack }: { onBack?: () => void }) {
  const [prompt, setPrompt] = useState('');
  const [tab, setTab] = useState<TabId>('all');
  const [search, setSearch] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const items = useMediaStore((s) => s.items);
  const trash = useMediaStore((s) => s.trash);
  const addItems = useMediaStore((s) => s.addItems);
  const updateItem = useMediaStore((s) => s.updateItem);
  const removeItem = useMediaStore((s) => s.removeItem);
  const restoreItem = useMediaStore((s) => s.restoreItem);
  const deleteForever = useMediaStore((s) => s.deleteForever);
  const gen = useGenStore();

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2500);
  }, []);

  const handleAddMedia = useCallback((type: string) => {
    if (type === 'upload') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*,video/*';
      input.multiple = true;
      input.onchange = async () => {
        const files = Array.from(input.files || []);
        if (!files.length) return;
        const newItems: MediaItem[] = [];
        for (const f of files) {
          const isVideo = f.type.startsWith('video');
          const url = URL.createObjectURL(f);
          let aspect = '16:9';
          if (!isVideo) {
            aspect = await new Promise<string>((resolve) => {
              const img = new Image();
              img.onload = () => {
                const r = img.naturalWidth / img.naturalHeight;
                if (Math.abs(r - 1) < 0.12) resolve('1:1');
                else if (Math.abs(r - 16 / 9) < 0.2) resolve('16:9');
                else if (Math.abs(r - 9 / 16) < 0.2) resolve('9:16');
                else if (Math.abs(r - 4 / 3) < 0.2) resolve('4:3');
                else if (Math.abs(r - 3 / 4) < 0.2) resolve('3:4');
                else resolve(r > 1 ? '16:9' : '9:16');
              };
              img.onerror = () => resolve('16:9');
              img.src = url;
            });
          }
          newItems.push({
            id: uuid(),
            prompt: f.name.replace(/\.[^.]+$/, ''),
            status: 'success',
            progress: 100,
            model: 'uploaded',
            aspect,
            duration: 0,
            mediaType: isVideo ? 'video' : 'image',
            createdAt: Date.now(),
            ...(isVideo ? { videoUrl: url } : { imageUrl: url }),
          });
        }
        addItems(newItems);
        showToast(`已添加 ${newItems.length} 个媒体`);
      };
      input.click();
    } else if (type === 'character') {
      gen.setMediaType('image');
      showToast('已切换到图像模式');
    } else if (type === 'scene') {
      gen.setMediaType('video');
      showToast('已切换到视频模式');
    } else if (type === 'collection') {
      showToast('合集功能开发中');
    }
  }, [addItems, gen, showToast]);

  const handleGenerate = useCallback((overridePrompt?: string) => {
    const p = (overridePrompt ?? prompt).trim();
    if (!p) return;
    generate(
      p,
      {
        mediaType: gen.mediaType,
        videoMode: gen.videoMode,
        videoModelId: gen.videoModelId,
        imageModelId: gen.imageModelId,
        aspect: gen.aspect,
        count: gen.count,
        duration: gen.duration,
        startImage: gen.startImage,
        endImage: gen.endImage,
        referenceImages: gen.referenceImages,
      },
      addItems,
      updateItem,
    );
    setPrompt('');
  }, [prompt, gen, addItems, updateItem]);

  const handleRetry = useCallback((id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    generate(
      item.prompt,
      {
        mediaType: item.mediaType,
        videoMode: gen.videoMode,
        videoModelId: item.mediaType === 'video' ? item.model : gen.videoModelId,
        imageModelId: item.mediaType === 'image' ? item.model : gen.imageModelId,
        aspect: item.aspect,
        count: 1,
        duration: item.duration,
        startImage: gen.startImage,
        endImage: gen.endImage,
        referenceImages: gen.referenceImages,
      },
      addItems,
      updateItem,
    );
    removeItem(id);
    showToast('已重新提交生成');
  }, [items, gen, addItems, updateItem, removeItem, showToast]);

  const handleReuse = useCallback((id: string) => {
    const item = items.find((i) => i.id === id) || trash.find((i) => i.id === id);
    if (item) {
      setPrompt(item.prompt);
      showToast('已填入 prompt');
    }
  }, [items, trash, showToast]);

  /* ---------- filtered items ---------- */
  const filtered = useMemo(() => {
    let list = items;
    if (tab === 'char') {
      list = list.filter((i) => i.mediaType === 'image');
    } else if (tab === 'scene') {
      list = list.filter((i) => i.mediaType === 'video');
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((i) => i.prompt.toLowerCase().includes(q));
    }
    return list;
  }, [items, tab, search]);

  /* ---------- render canvas ---------- */
  let canvasContent;
  if (tab === 'tools') {
    canvasContent = <ToolsMarket onBack={() => setTab('all')} />;
  } else if (tab === 'trash') {
    canvasContent = trash.length === 0 ? (
      <EmptyState>
        <Icon name="delete_outline" style={{ fontSize: 64, opacity: 0.3 }} />
        <div>回收站为空</div>
      </EmptyState>
    ) : (
      <TileGrid>
        {trash.map((it) => (
          <div key={it.id} style={{ position: 'relative' }}>
            <MediaTile item={it} onReuse={handleReuse} onDelete={deleteForever} />
            <button
              onClick={() => { restoreItem(it.id); showToast('已恢复'); }}
              style={{
                position: 'absolute', bottom: 8, left: 8, zIndex: 10,
                padding: '4px 10px', borderRadius: radius.chip,
                background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)',
                color: '#fff', fontSize: fontSize.xs,
                display: 'flex', alignItems: 'center', gap: 4,
              }}
            >
              <Icon name="restore" style={{ fontSize: 14 }} />
              恢复
            </button>
          </div>
        ))}
      </TileGrid>
    );
  } else if (filtered.length === 0) {
    const hints: Record<string, { icon: string; text: string }> = {
      all: { icon: '🌸', text: 'Start creating or drop media' },
      char: { icon: 'accessibility_new', text: '生成的角色图像会出现在这里' },
      scene: { icon: 'movie', text: '生成的视频场景会出现在这里' },
    };
    const h = hints[tab] || hints.all;
    canvasContent = (
      <EmptyState>
        {tab === 'all' ? (
          <div className="flower">{h.icon}</div>
        ) : (
          <Icon name={h.icon} style={{ fontSize: 56, opacity: 0.3 }} />
        )}
        <div>{h.text}</div>
      </EmptyState>
    );
  } else {
    canvasContent = (
      <TileGrid>
        {filtered.map((it) => (
          <MediaTile
            key={it.id}
            item={it}
            onRetry={handleRetry}
            onReuse={handleReuse}
            onDelete={removeItem}
          />
        ))}
      </TileGrid>
    );
  }

  const trashCount = trash.length;

  return (
    <Shell>
      <Topbar>
        <IconBtn title="返回" onClick={() => (onBack ? onBack() : showToast('已在项目主页'))}>
          <Icon name="arrow_back" />
        </IconBtn>
        <ProjectName defaultValue="未命名项目" />
        <IconBtn title="更多" onClick={() => showToast('项目菜单')}>
          <Icon name="more_vert" />
        </IconBtn>
        <Spacer />
        <SearchBox>
          <Icon name="search" style={{ fontSize: 18 }} />
          <input
            placeholder="搜索媒体"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </SearchBox>
        <IconBtn title="排序筛选" onClick={() => showToast('筛选功能开发中')}>
          <Icon name="filter_list" />
        </IconBtn>
        <AddMedia onAction={handleAddMedia} />
        <IconBtn title="帮助" onClick={() => showToast('Flow Studio — 视频生成工作台')}>
          <Icon name="help" />
        </IconBtn>
        <IconBtn title="设置" onClick={() => showToast(`模型: ${gen.videoModelId} · 比例: ${gen.aspect}`)}>
          <Icon name="settings" />
        </IconBtn>
        <Avatar title="PRO 账号" onClick={() => showToast('PRO 账号 · yangzhuxin989')}>Y</Avatar>
      </Topbar>

      <Main>
        <Sidebar $collapsed={sidebarCollapsed}>
          {TABS.map((t) => (
            <NavTab
              key={t.id}
              $active={tab === t.id}
              onClick={() => setTab(t.id)}
              title={t.label}
              style={{ position: 'relative' }}
            >
              <Icon name={t.icon} />
              {!sidebarCollapsed && <span className="label">{t.label}</span>}
              {t.id === 'trash' && trashCount > 0 && (
                <span className="badge">{trashCount}</span>
              )}
            </NavTab>
          ))}
          <div style={{ flex: 1 }} />
          <IconBtn
            title={sidebarCollapsed ? '展开边栏' : '收起边栏'}
            onClick={() => setSidebarCollapsed((v) => !v)}
          >
            <Icon name={sidebarCollapsed ? 'left_panel_open' : 'left_panel_close'} />
          </IconBtn>
        </Sidebar>

        <Canvas>
          {canvasContent}
        </Canvas>
      </Main>

      <ComposerWrap>
        {gen.mediaType === 'video' && gen.videoMode === 'first-last' && (
          <div style={{ paddingInline: 4 }}>
            <FrameUploader />
          </div>
        )}
        {gen.mediaType === 'video' && gen.videoMode === 'ingredients' && (
          <div style={{ paddingInline: 4 }}>
            <ReferenceUploader />
          </div>
        )}
        <PromptBox>
          <PromptInput
            placeholder="What do you want to create?"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleGenerate();
            }}
            rows={1}
          />
        </PromptBox>
        <ComposerBar>
          <IconBtn title="上传参考图" onClick={() => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*';
            input.onchange = () => {
              const f = input.files?.[0];
              if (f) {
                import('./../lib/imageCompress').then((m) =>
                  m.fileToCompressedDataURL(f).then((d) => {
                    gen.addReferenceImage(d);
                    if (gen.videoMode !== 'ingredients') gen.setVideoMode('ingredients');
                    showToast('已添加参考图');
                  }),
                );
              }
            };
            input.click();
          }}>
            <Icon name="add_2" />
          </IconBtn>
          <Chip title="AI 助手" onClick={() => showToast('AI 助手开发中')}>
            <Icon name="auto_awesome" style={{ fontSize: 14 }} />
            Agent
          </Chip>
          <ModelPicker />
          <CreateBtn disabled={!prompt.trim()} onClick={() => handleGenerate()} title="生成">
            <Icon name="arrow_forward" style={{ fontSize: 16 }} />
            Create
          </CreateBtn>
        </ComposerBar>
      </ComposerWrap>

      {toastMsg && <Toast>{toastMsg}</Toast>}
    </Shell>
  );
}

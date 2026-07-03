import { useState, useRef, useEffect } from 'react';
import styled from 'styled-components';
import { useGenStore } from '../store/generationStore';
import {
  videoModels,
  imageModels,
  videoAspectRatios,
  imageAspectRatios,
  counts,
  aspectIcon,
  formatCount,
} from '../data/modelConfig';
import { colors, fontSize, radius, transition, space } from '../styles/tokens';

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

/* ---------- trigger chip ---------- */
const Wrap = styled.div`
  position: relative;
`;
const Chip = styled.button<{ $open?: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: ${radius.chip};
  background: ${(p) => (p.$open ? colors.surface.a15 : colors.surface.a5)};
  color: ${colors.textSecondary};
  font-size: ${fontSize.xs};
  font-weight: 500;
  transition: ${transition.state};
  &:hover {
    background: ${colors.surface.a15};
    color: ${colors.textPrimary};
  }
`;

/* ---------- popover ---------- */
const Popover = styled.div`
  position: absolute;
  bottom: calc(100% + 8px);
  left: 0;
  min-width: 380px;
  background: ${colors.cardRaised};
  backdrop-filter: blur(20px);
  border: 1px solid ${colors.surface.a15};
  border-radius: ${radius.lg};
  padding: ${space.lg};
  display: flex;
  flex-direction: column;
  gap: ${space.md};
  z-index: 100;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
  animation: mp-in 0.2s ease-out;
  @keyframes mp-in {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;
const Row = styled.div`
  display: flex;
  align-items: center;
  gap: ${space.xs};
`;
const Label = styled.div`
  font-size: ${fontSize.xs};
  color: ${colors.textSecondary};
  margin-bottom: 6px;
`;

/* ---------- tabs ---------- */
const TabGroup = styled(Row)`
  gap: ${space.xs};
`;
const Tab = styled.button<{ $active?: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: ${radius.chip};
  background: ${(p) => (p.$active ? colors.surface.a25 : 'transparent')};
  color: ${(p) => (p.$active ? colors.textPrimary : colors.textSecondary)};
  font-size: ${fontSize.xs};
  font-weight: 500;
  transition: ${transition.state};
  &:hover {
    background: ${colors.surface.a15};
  }
`;
const OptBtn = styled.button<{ $active?: boolean }>`
  padding: 6px 12px;
  border-radius: ${radius.chip};
  background: ${(p) => (p.$active ? colors.surface.a25 : colors.surface.a5)};
  color: ${(p) => (p.$active ? colors.textPrimary : colors.textSecondary)};
  font-size: ${fontSize.xs};
  font-weight: 500;
  transition: ${transition.state};
  display: inline-flex;
  align-items: center;
  gap: 4px;
  &:hover {
    background: ${colors.surface.a15};
    color: ${colors.textPrimary};
  }
`;
const Divider = styled.div`
  height: 1px;
  background: ${colors.surface.a10};
  margin: 4px 0;
`;
const ModelRow = styled(Row)`
  flex-wrap: wrap;
`;
const CreditsRow = styled(Row)`
  justify-content: flex-end;
  color: ${colors.textSecondary};
  font-size: ${fontSize.xs};
  a {
    color: ${colors.textSecondary};
    text-decoration: underline;
  }
`;

/* ---------- 组件 ---------- */
export default function ModelPicker() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const s = useGenStore();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const video = videoModels.find((m) => m.id === s.videoModelId)!;
  const image = imageModels.find((m) => m.id === s.imageModelId)!;
  const aspects = s.mediaType === 'video' ? videoAspectRatios : imageAspectRatios;
  const durations = video.durations;

  // credits 计算（图片模式无 credit 定义，显示 —）
  const perUnit =
    s.mediaType === 'video' ? video.creditsPerDuration[s.duration] ?? 0 : 0;
  const credits = perUnit > 0 ? perUnit * s.count : null;

  // chip 显示
  const chipText =
    s.mediaType === 'video'
      ? `Video · ${s.duration}s`
      : image.name;

  return (
    <Wrap ref={ref}>
      <Chip $open={open} onClick={() => setOpen((v) => !v)}>
        <Icon
          name={s.mediaType === 'video' ? 'videocam' : 'image'}
          style={{ fontSize: 14 }}
        />
        {chipText}
        <Icon name={aspectIcon[s.aspect] || 'crop_16_9'} style={{ fontSize: 14 }} />
        <span>{formatCount(s.count)}</span>
      </Chip>

      {open && (
        <Popover>
          {/* 类型 */}
          <div>
            <Label>类型</Label>
            <TabGroup>
              <Tab
                $active={s.mediaType === 'image'}
                onClick={() => s.setMediaType('image')}
              >
                <Icon name="image" style={{ fontSize: 14 }} /> Image
              </Tab>
              <Tab
                $active={s.mediaType === 'video'}
                onClick={() => s.setMediaType('video')}
              >
                <Icon name="play_circle" style={{ fontSize: 14 }} /> Video
              </Tab>
            </TabGroup>
          </div>

          {/* Video 子模式 */}
          {s.mediaType === 'video' && (
            <div>
              <Label>模式</Label>
              <TabGroup>
                <Tab $active={s.videoMode === 'frames'} onClick={() => s.setVideoMode('frames')}>
                  <Icon name="crop_free" style={{ fontSize: 14 }} /> Frames
                </Tab>
                <Tab $active={s.videoMode === 'ingredients'} onClick={() => s.setVideoMode('ingredients')}>
                  <Icon name="extension" style={{ fontSize: 14 }} /> Ingredients
                </Tab>
                <Tab $active={s.videoMode === 'first-last'} onClick={() => s.setVideoMode('first-last')}>
                  <Icon name="filter_frames" style={{ fontSize: 14 }} /> 首尾帧
                </Tab>
              </TabGroup>
              {s.videoMode === 'first-last' && (
                <div style={{ fontSize: fontSize.xs, color: colors.textSecondary, marginTop: -4 }}>
                  首帧+尾帧插值 · Veo 用 i2v_fl（Omni 无首尾帧，自动退回 Veo Fast）
                </div>
              )}
            </div>
          )}

          {/* 比例 */}
          <div>
            <Label>比例</Label>
            <ModelRow>
              {aspects.map((a) => (
                <OptBtn
                  key={a}
                  $active={s.aspect === a}
                  onClick={() => s.setAspect(a)}
                >
                  <Icon name={aspectIcon[a]} style={{ fontSize: 14 }} />
                  {a}
                </OptBtn>
              ))}
            </ModelRow>
          </div>

          {/* 数量 */}
          <div>
            <Label>数量</Label>
            <ModelRow>
              {counts.map((c) => (
                <OptBtn
                  key={c}
                  $active={s.count === c}
                  onClick={() => s.setCount(c)}
                >
                  {formatCount(c)}
                </OptBtn>
              ))}
            </ModelRow>
          </div>

          {/* Video 时长 */}
          {s.mediaType === 'video' && (
            <div>
              <Label>时长</Label>
              <ModelRow>
                {durations.map((d) => (
                  <OptBtn
                    key={d}
                    $active={s.duration === d}
                    onClick={() => s.setDuration(d)}
                  >
                    {d}s
                  </OptBtn>
                ))}
              </ModelRow>
            </div>
          )}

          <Divider />

          {/* 模型选择 */}
          <div>
            <Label>{s.mediaType === 'video' ? '视频模型' : '图像模型'}</Label>
            <ModelRow>
              {(s.mediaType === 'video' ? videoModels : imageModels).map((m: any) => (
                <OptBtn
                  key={m.id}
                  $active={
                    s.mediaType === 'video'
                      ? s.videoModelId === m.id
                      : s.imageModelId === m.id
                  }
                  onClick={() =>
                    s.mediaType === 'video'
                      ? s.setVideoModel(m.id)
                      : s.setImageModel(m.id)
                  }
                >
                  {m.name}
                  {m.badge && (
                    <span style={{ opacity: 0.6, marginLeft: 4 }}>{m.badge}</span>
                  )}
                </OptBtn>
              ))}
            </ModelRow>
          </div>

          <CreditsRow>
            <Icon name="bolt" style={{ fontSize: 14 }} />
            {credits !== null ? `${credits} credits` : '—'}
          </CreditsRow>
        </Popover>
      )}
    </Wrap>
  );
}

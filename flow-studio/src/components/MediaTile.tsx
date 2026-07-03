import styled, { keyframes } from 'styled-components';
import { colors, fontSize, radius, transition } from '../styles/tokens';
import type { MediaItem } from '../store/mediaStore';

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

const aspectToRatio = (a: string) => {
  switch (a) {
    case '9:16':
      return '9 / 16';
    case '1:1':
      return '1 / 1';
    case '4:3':
      return '4 / 3';
    case '3:4':
      return '3 / 4';
    default:
      return '16 / 9';
  }
};

/* ════════════════════════════════════════════
   KEYFRAMES
   ════════════════════════════════════════════ */

const auroraA = keyframes`
  0%, 100% { transform: translate(0%, 0%) scale(1); }
  33%      { transform: translate(4%, -3%) scale(1.06); }
  66%      { transform: translate(-3%, 4%) scale(0.97); }
`;

const auroraB = keyframes`
  0%, 100% { transform: translate(0%, 0%) scale(1); }
  50%      { transform: translate(-5%, 4%) scale(1.1); }
`;

const cometSpin = keyframes`
  to { transform: rotate(360deg); }
`;

const breathe = keyframes`
  0%, 100% { transform: translate(-50%, -50%) scale(0.9);  opacity: 0.35; }
  50%      { transform: translate(-50%, -50%) scale(1.15); opacity: 0.65; }
`;

const textShimmer = keyframes`
  0%, 100% { opacity: 0.75; }
  50%      { opacity: 1; }
`;

const floatUp = keyframes`
  0%   { transform: translateY(10px) translateX(0) scale(0.3); opacity: 0; }
  15%  { opacity: 0.5; }
  85%  { opacity: 0.25; }
  100% { transform: translateY(-55px) translateX(6px) scale(1); opacity: 0; }
`;

const barGlow = keyframes`
  0%, 100% { box-shadow: 0 0 6px rgba(192, 132, 252, 0.35); }
  50%      { box-shadow: 0 0 14px rgba(192, 132, 252, 0.6), 0 0 4px rgba(129, 140, 248, 0.4); }
`;

const fillShift = keyframes`
  0%   { background-position: -200% 0; }
  100% { background-position: 200% 0; }
`;

const dotBounce = keyframes`
  0%, 100% { opacity: 0.25; transform: scale(0.8); }
  50%      { opacity: 1; transform: scale(1.25); }
`;

const fadeIn = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

/* ════════════════════════════════════════════
   TILE
   ════════════════════════════════════════════ */

const Tile = styled.div<{ $status: MediaItem['status']; $aspect: string }>`
  position: relative;
  aspect-ratio: ${(p) => aspectToRatio(p.$aspect)};
  background: ${colors.card};
  border-radius: ${radius.lg};
  overflow: hidden;
  border: 1px solid ${colors.surface.a10};
  transition: ${transition.hover};
  &:hover {
    transform: scale(1.02);
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.5);
    border-color: ${colors.surface.a25};
  }
`;

/* ════════════════════════════════════════════
   AURORA BACKGROUND  (generating / queued)
   ════════════════════════════════════════════ */

const AuroraBg = styled.div`
  position: absolute;
  inset: -15%;
  background:
    radial-gradient(ellipse 40% 50% at 30% 35%, rgba(99, 102, 241, 0.20), transparent 60%),
    radial-gradient(ellipse 35% 45% at 70% 65%, rgba(168, 85, 247, 0.16), transparent 60%),
    radial-gradient(ellipse 50% 40% at 50% 50%, rgba(59, 130, 246, 0.10), transparent 70%);
  animation: ${auroraA} 8s ease-in-out infinite;

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background:
      radial-gradient(ellipse 30% 40% at 80% 30%, rgba(217, 70, 239, 0.12), transparent 60%),
      radial-gradient(ellipse 25% 35% at 20% 70%, rgba(139, 92, 246, 0.10), transparent 60%);
    animation: ${auroraB} 11s ease-in-out infinite;
  }
`;

const DarkVignette = styled.div`
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, transparent 25%, rgba(0, 0, 0, 0.55) 100%);
  pointer-events: none;
`;

/* ════════════════════════════════════════════
   FLOATING PARTICLES
   ════════════════════════════════════════════ */

const PARTICLE_COLORS = [
  'rgba(192, 132, 252, 0.6)',
  'rgba(129, 140, 248, 0.5)',
  'rgba(96, 165, 250, 0.4)',
  'rgba(217, 70, 239, 0.35)',
];

const Particles = styled.div`
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
`;

const Particle = styled.span<{ $delay: number; $left: number; $size: number; $dur: number; $color: string }>`
  position: absolute;
  bottom: 8%;
  left: ${(p) => p.$left}%;
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size}px;
  border-radius: 50%;
  background: ${(p) => p.$color};
  filter: blur(0.5px);
  animation: ${floatUp} ${(p) => p.$dur}s ease-out infinite;
  animation-delay: ${(p) => p.$delay}s;
`;

/* ════════════════════════════════════════════
   PROGRESS RING  (conic comet + SVG arc)
   ════════════════════════════════════════════ */

const RingArea = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
`;

const RingBox = styled.div`
  position: relative;
  width: 76px;
  height: 76px;
`;

/* rotating comet sweep — purely decorative */
const Comet = styled.div`
  position: absolute;
  inset: -3px;
  border-radius: 50%;
  background: conic-gradient(
    from 0deg,
    transparent 0deg,
    transparent 260deg,
    rgba(192, 132, 252, 0.12) 290deg,
    rgba(192, 132, 252, 0.45) 330deg,
    rgba(255, 255, 255, 0.85) 358deg,
    transparent 360deg
  );
  -webkit-mask: radial-gradient(circle, transparent 29px, black 30px, black 37px, transparent 38px);
  mask: radial-gradient(circle, transparent 29px, black 30px, black 37px, transparent 38px);
  animation: ${cometSpin} 1.6s linear infinite;
`;

/* breathing glow orb behind ring */
const GlowOrb = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  width: 54px;
  height: 54px;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgba(192, 132, 252, 0.18),
    rgba(129, 140, 248, 0.10) 50%,
    transparent 70%
  );
  animation: ${breathe} 2.6s ease-in-out infinite;
`;

const ProgressSvg = styled.svg`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
`;

const RingCenterBox = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
`;

const PctText = styled.div`
  font-size: 16px;
  font-weight: 600;
  color: ${colors.textPrimary};
  font-variant-numeric: tabular-nums;
  animation: ${textShimmer} 2s ease-in-out infinite;
  text-shadow: 0 0 10px rgba(192, 132, 252, 0.35);
`;

const StatusLabel = styled.div`
  font-size: ${fontSize.xs};
  color: ${colors.textSecondary};
  letter-spacing: 0.4px;
`;

/* ════════════════════════════════════════════
   BOTTOM PROGRESS BAR
   ════════════════════════════════════════════ */

const BarTrack = styled.div`
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 14px;
  height: 2px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 999px;
  overflow: hidden;
`;

const BarFill = styled.div<{ $pct: number }>`
  height: 100%;
  width: ${(p) => Math.max(p.$pct, 3)}%;
  background: linear-gradient(
    90deg,
    rgba(192, 132, 252, 0.8),
    rgba(129, 140, 248, 0.95),
    rgba(192, 132, 252, 0.8)
  );
  background-size: 200% 100%;
  border-radius: 999px;
  transition: width 0.6s cubic-bezier(0.16, 1, 0.3, 1);
  animation: ${barGlow} 2s ease-in-out infinite, ${fillShift} 3s linear infinite;
`;

/* ════════════════════════════════════════════
   QUEUED
   ════════════════════════════════════════════ */

const QueuedDots = styled.div`
  display: flex;
  gap: 6px;
  span {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: rgba(218, 220, 224, 0.5);
    animation: ${dotBounce} 1.4s ease-in-out infinite;
    &:nth-child(2) { animation-delay: 0.2s; }
    &:nth-child(3) { animation-delay: 0.4s; }
  }
`;

/* ════════════════════════════════════════════
   SUCCESS
   ════════════════════════════════════════════ */

const Video = styled.video`
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
`;
const StyledImage = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
`;

const HoverBar = styled.div`
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
  ${Tile}:hover & {
    opacity: 1;
  }
`;
const HoverBtn = styled.button`
  width: 30px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  color: #fff;
  transition: ${transition.state};
  &:hover {
    background: rgba(0, 0, 0, 0.8);
  }
`;

const PromptChip = styled.div`
  position: absolute;
  left: 8px;
  bottom: 8px;
  right: 8px;
  font-size: ${fontSize.xs};
  color: rgba(255, 255, 255, 0.8);
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(8px);
  padding: 4px 8px;
  border-radius: ${radius.xs};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0;
  transition: opacity 0.2s;
  ${Tile}:hover & {
    opacity: 1;
  }
`;

/* ════════════════════════════════════════════
   FAILED
   ════════════════════════════════════════════ */

const FailedOverlay = styled(RingArea)`
  gap: 8px;
  animation: ${fadeIn} 0.3s ease-out;
`;
const FailedActions = styled.div`
  display: flex;
  gap: 8px;
  margin-top: 8px;
`;
const ActBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border-radius: ${radius.chip};
  background: ${colors.surface.a15};
  color: ${colors.textPrimary};
  font-size: ${fontSize.xs};
  transition: ${transition.state};
  &:hover {
    background: ${colors.surface.a25};
  }
`;

/* ════════════════════════════════════════════
   CONSTANTS
   ════════════════════════════════════════════ */

const RING_R = 30;
const RING_C = 2 * Math.PI * RING_R;

const PARTICLES = [
  { delay: 0,   left: 20, size: 3,   dur: 5,   color: PARTICLE_COLORS[0] },
  { delay: 1.2, left: 45, size: 2.5, dur: 6,   color: PARTICLE_COLORS[1] },
  { delay: 2.5, left: 65, size: 4,   dur: 4.5, color: PARTICLE_COLORS[2] },
  { delay: 3.5, left: 35, size: 2,   dur: 5.5, color: PARTICLE_COLORS[3] },
  { delay: 0.8, left: 78, size: 3,   dur: 5,   color: PARTICLE_COLORS[0] },
];

/* ════════════════════════════════════════════
   COMPONENT
   ════════════════════════════════════════════ */

export default function MediaTile({
  item,
  onRetry,
  onReuse,
  onDelete,
}: {
  item: MediaItem;
  onRetry?: (id: string) => void;
  onReuse?: (id: string) => void;
  onDelete?: (id: string) => void;
}) {
  /* ===== success ===== */
  if (item.status === 'success' && (item.videoUrl || item.imageUrl)) {
    const isVideo = item.mediaType === 'video';
    return (
      <Tile $status={item.status} $aspect={item.aspect}>
        {isVideo ? (
          <Video src={item.videoUrl} poster={item.posterUrl} controls loop muted playsInline />
        ) : (
          <StyledImage src={item.imageUrl} alt={item.prompt} />
        )}
        <HoverBar>
          <HoverBtn
            title="下载"
            onClick={() => {
              const url = item.videoUrl || item.imageUrl;
              if (url) window.open(url, '_blank');
            }}
          >
            <Icon name="download" style={{ fontSize: 16 }} />
          </HoverBtn>
          {onReuse && (
            <HoverBtn title="复用 prompt" onClick={() => onReuse(item.id)}>
              <Icon name="autorenew" style={{ fontSize: 16 }} />
            </HoverBtn>
          )}
          {onDelete && (
            <HoverBtn title="删除" onClick={() => onDelete(item.id)}>
              <Icon name="delete" style={{ fontSize: 16 }} />
            </HoverBtn>
          )}
        </HoverBar>
        <PromptChip>{item.prompt}</PromptChip>
      </Tile>
    );
  }

  /* ===== failed ===== */
  if (item.status === 'failed') {
    return (
      <Tile $status={item.status} $aspect={item.aspect}>
        <FailedOverlay>
          <Icon name="error_outline" style={{ fontSize: 32, color: colors.danger }} />
          <StatusLabel>{item.error || '生成失败'}</StatusLabel>
          <FailedActions>
            {onRetry && (
              <ActBtn onClick={() => onRetry(item.id)}>
                <Icon name="refresh" style={{ fontSize: 14 }} />
                重试
              </ActBtn>
            )}
            {onReuse && (
              <ActBtn onClick={() => onReuse(item.id)}>
                <Icon name="edit" style={{ fontSize: 14 }} />
                复用
              </ActBtn>
            )}
            {onDelete && (
              <ActBtn onClick={() => onDelete(item.id)}>
                <Icon name="delete" style={{ fontSize: 14 }} />
              </ActBtn>
            )}
          </FailedActions>
        </FailedOverlay>
      </Tile>
    );
  }

  /* ===== queued ===== */
  if (item.status === 'queued') {
    return (
      <Tile $status={item.status} $aspect={item.aspect}>
        <AuroraBg />
        <DarkVignette />
        <RingArea>
          <QueuedDots>
            <span /><span /><span />
          </QueuedDots>
          <StatusLabel>排队中…</StatusLabel>
        </RingArea>
      </Tile>
    );
  }

  /* ===== generating ===== */
  const pct = Math.round(item.progress);
  const offset = RING_C * (1 - pct / 100);

  return (
    <Tile $status="generating" $aspect={item.aspect}>
      <AuroraBg />
      <DarkVignette />
      <Particles>
        {PARTICLES.map((p, i) => (
          <Particle
            key={i}
            $delay={p.delay}
            $left={p.left}
            $size={p.size}
            $dur={p.dur}
            $color={p.color}
          />
        ))}
      </Particles>
      <RingArea>
        <RingBox>
          <GlowOrb />
          <Comet />
          <ProgressSvg viewBox="0 0 76 76">
            <defs>
              <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#c084fc" />
                <stop offset="50%" stopColor="#818cf8" />
                <stop offset="100%" stopColor="#60a5fa" />
              </linearGradient>
              <filter id="ringGlow">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <circle cx="38" cy="38" r={RING_R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="2.5" />
            <circle
              cx="38"
              cy="38"
              r={RING_R}
              fill="none"
              stroke="url(#ringGrad)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={RING_C}
              strokeDashoffset={offset}
              filter="url(#ringGlow)"
              style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(0.16, 1, 0.3, 1)' }}
            />
          </ProgressSvg>
          <RingCenterBox>
            <PctText>{pct}%</PctText>
          </RingCenterBox>
        </RingBox>
        <StatusLabel>生成中</StatusLabel>
      </RingArea>
      <BarTrack>
        <BarFill $pct={pct} />
      </BarTrack>
    </Tile>
  );
}

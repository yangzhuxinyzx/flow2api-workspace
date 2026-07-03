import { useState, useRef, useEffect, type ReactNode } from 'react';
import styled, { keyframes } from 'styled-components';
import { colors, fonts, fontSize, radius } from '../styles/tokens';

/* ═══════════ KEYFRAMES ═══════════ */
export const splitIn = keyframes`
  to { opacity: 1; transform: translateY(0); }
`;
export const gradientFlow = keyframes`
  to { background-position: 200% center; }
`;
export const shimmer = keyframes`
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
`;
export const floatUp = keyframes`
  from { opacity: 0; transform: translateY(40px); }
  to   { opacity: 1; transform: translateY(0); }
`;

/* ═══════════ HOOKS ═══════════ */

/** 滚动进度 0→1 */
export function useScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return p;
}

/** 鼠标位置 */
export function useMouse() {
  const [pos, setPos] = useState({ x: -999, y: -999 });
  useEffect(() => {
    const onMove = (e: MouseEvent) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);
  return pos;
}

/** 数字滚动（进入视口触发） */
export function useCountUp(target: number, duration = 2200) {
  const ref = useRef<HTMLSpanElement>(null);
  const [val, setVal] = useState(0);
  const done = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !done.current) {
        done.current = true;
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          setVal(target * (1 - Math.pow(1 - t, 3)));
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.4 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [target, duration]);
  return { ref, val };
}

/** 3D 倾斜 hover */
export function useTilt<T extends HTMLElement = HTMLDivElement>(maxDeg = 6) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(800px) rotateY(${x * maxDeg}deg) rotateX(${-y * maxDeg}deg) translateY(-6px)`;
      });
    };
    const reset = () => { el.style.transform = ''; };
    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', reset);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', reset);
    };
  }, [maxDeg]);
  return ref;
}

/* ═══════════ 效果组件 ═══════════ */

/** 逐词渐入标题（用 styled-components 组件，不能在内联 style 里用 keyframes） */
const SplitWord = styled.span<{ $delay: number }>`
  display: inline-block;
  opacity: 0;
  transform: translateY(30px);
  animation: ${splitIn} 0.9s cubic-bezier(0.16, 1, 0.3, 1) ${(p) => p.$delay}s forwards;
`;

export function SplitText({ text, delay = 0, className }: { text: string; delay?: number; className?: string }) {
  const words = text.split(' ');
  return (
    <span className={className}>
      {words.map((w, i) => (
        <SplitWord key={i} $delay={delay + i * 0.07}>
          {w}{i < words.length - 1 ? ' ' : ''}
        </SplitWord>
      ))}
    </span>
  );
}

/** 渐变流动文字 */
export const GradientText = styled.span`
  background: linear-gradient(90deg, #fff 0%, #c084fc 25%, #818cf8 50%, #60a5fa 75%, #fff 100%);
  background-size: 200% auto;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  color: transparent;
  animation: ${gradientFlow} 8s linear infinite;
`;

/** 滚动进度条 */
export function ScrollProgress() {
  const p = useScrollProgress();
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0,
      height: 2, zIndex: 100, pointerEvents: 'none',
      background: 'linear-gradient(90deg, #8b5cf6, #6366f1, #3b82f6)',
      transformOrigin: 'left center',
      transform: `scaleX(${p})`,
      transition: 'transform 0.08s linear',
    }} />
  );
}

/** 鼠标跟随光晕 */
export function CursorGlow() {
  const { x, y } = useMouse();
  if (x < 0) return null;
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0,
      width: 500, height: 500,
      borderRadius: '50%',
      background: 'radial-gradient(circle, rgba(139,92,246,0.07), rgba(99,102,241,0.03) 40%, transparent 65%)',
      pointerEvents: 'none', zIndex: 1,
      transform: `translate(${x - 250}px, ${y - 250}px)`,
      transition: 'transform 0.12s ease-out',
      mixBlendMode: 'screen',
    }} />
  );
}

/** 磁性按钮 */
export function MagneticButton({ children, onClick, style }: { children: ReactNode; onClick?: () => void; style?: React.CSSProperties }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const d = Math.hypot(e.clientX - cx, e.clientY - cy);
      if (d < 100) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const dx = (e.clientX - cx) * 0.15;
          const dy = (e.clientY - cy) * 0.15;
          el.style.transform = `translate(${dx}px, ${dy}px)`;
        });
      } else {
        el.style.transform = '';
      }
    };
    window.addEventListener('mousemove', onMove);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('mousemove', onMove); };
  }, []);
  return (
    <button ref={ref} onClick={onClick} style={{
      transition: 'transform 0.4s cubic-bezier(0.16,1,0.3,1), box-shadow 0.3s',
      ...style,
    }}>{children}</button>
  );
}

/* ═══════════ 统计数字带 ═══════════ */
const STATS = [
  { value: 10, suffix: 'M+', label: 'Creators worldwide', decimals: 0 },
  { value: 500, suffix: 'M+', label: 'Videos generated', decimals: 0 },
  { value: 99.9, suffix: '%', label: 'Uptime SLA', decimals: 1 },
  { value: 4.9, suffix: '/5', label: 'Creator rating', decimals: 1 },
];

const StatSection = styled.section`
  padding: 80px 32px;
  border-top: 1px solid rgba(255,255,255,0.06);
  border-bottom: 1px solid rgba(255,255,255,0.06);
  background: rgba(255,255,255,0.015);
`;
const StatGrid = styled.div`
  max-width: 1100px; margin: 0 auto;
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 32px;
  @media (max-width: 700px) { grid-template-columns: repeat(2, 1fr); }
`;
const StatBox = styled.div` text-align: center; `;
const StatNumber = styled.div`
  font-family: ${fonts.display};
  font-size: clamp(32px, 4vw, 52px);
  font-weight: 600;
  letter-spacing: -1px;
  background: linear-gradient(135deg, #fff, rgba(192,132,252,0.8));
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
`;
const StatLabel = styled.div`
  font-size: ${fontSize.xs};
  color: ${colors.textSecondary};
  margin-top: 8px;
  letter-spacing: 0.3px;
`;

function StatItem({ value, suffix, label, decimals }: { value: number; suffix: string; label: string; decimals: number }) {
  const { ref, val } = useCountUp(value);
  return (
    <StatBox>
      <StatNumber>
        <span ref={ref}>{decimals > 0 ? val.toFixed(decimals) : Math.round(val)}</span>
        {suffix}
      </StatNumber>
      <StatLabel>{label}</StatLabel>
    </StatBox>
  );
}

export function StatBand() {
  return (
    <StatSection>
      <StatGrid>
        {STATS.map((s, i) => <StatItem key={i} {...s} />)}
      </StatGrid>
    </StatSection>
  );
}

/* ═══════════ How It Works ═══════════ */
const STEPS = [
  { num: '01', icon: 'edit_note', title: 'Describe', desc: "Type your vision in natural language. Be as specific or open-ended as you like." },
  { num: '02', icon: 'auto_awesome', title: 'Generate', desc: "Google's most advanced models create high-fidelity video, images, and audio in seconds." },
  { num: '03', icon: 'tune', title: 'Refine', desc: 'Use natural language to iterate. Adjust individual elements without starting over.' },
  { num: '04', icon: 'download', title: 'Export', desc: 'Download in up to 4K with native audio. Share directly from Flow.' },
];

const StepsSection = styled.section`
  padding: 120px 32px;
  position: relative;
`;
const StepsInner = styled.div` max-width: 1200px; margin: 0 auto; `;
const StepsGrid = styled.div`
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; margin-top: 56px;
  @media (max-width: 900px) { grid-template-columns: repeat(2, 1fr); }
  @media (max-width: 560px) { grid-template-columns: 1fr; }
`;
const StepCard = styled.div`
  position: relative; padding: 36px 28px;
  border-radius: ${radius.lg};
  background: linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0.01));
  border: 1px solid rgba(255,255,255,0.08);
  transition: border-color 0.4s, background 0.4s;
  overflow: hidden;
  &::before {
    content: ''; position: absolute; inset: 0;
    background: radial-gradient(circle at 50% 0%, rgba(139,92,246,0.1), transparent 60%);
    opacity: 0; transition: opacity 0.4s;
  }
  &:hover { border-color: rgba(192,132,252,0.3); }
  &:hover::before { opacity: 1; }
`;
const StepNum = styled.div`
  font-family: ${fonts.display}; font-size: 14px; font-weight: 600;
  color: rgba(192,132,252,0.6); letter-spacing: 1px; margin-bottom: 20px;
`;
const StepIcon = styled.div`
  width: 48px; height: 48px; border-radius: ${radius.md};
  background: rgba(139,92,246,0.1); border: 1px solid rgba(139,92,246,0.2);
  display: flex; align-items: center; justify-content: center; margin-bottom: 20px; color: #c084fc;
`;
const StepTitle = styled.h3`
  font-family: ${fonts.display}; font-size: 22px; font-weight: 500; margin-bottom: 10px;
`;
const StepDesc = styled.p`
  font-size: ${fontSize.sm}; color: ${colors.textSecondary}; line-height: 1.6;
`;

export function HowItWorks() {
  const reveal = useRevealSection();
  return (
    <StepsSection id="how-it-works" ref={reveal.ref as any}>
      <StepsInner>
        <RevealDiv $vis={reveal.vis}>
          <div style={{ fontSize: fontSize.sm, color: 'rgba(255,255,255,0.4)', marginBottom: 8 }}>How It Works</div>
          <h2 style={{ fontFamily: fonts.display, fontSize: 'clamp(28px,3.5vw,44px)', fontWeight: 500, lineHeight: 1.15, letterSpacing: '-0.8px', marginBottom: 16 }}>
            From idea to reality<br /><GradientText>in four steps</GradientText>
          </h2>
        </RevealDiv>
        <RevealDiv $vis={reveal.vis}>
          <StepsGrid>
            {STEPS.map((s) => (
              <StepCard key={s.num}>
                <StepNum>{s.num}</StepNum>
                <StepIcon><span className="material-symbols-rounded">{s.icon}</span></StepIcon>
                <StepTitle>{s.title}</StepTitle>
                <StepDesc>{s.desc}</StepDesc>
              </StepCard>
            ))}
          </StepsGrid>
        </RevealDiv>
      </StepsInner>
    </StepsSection>
  );
}

/* ═══════════ 底部 CTA ═══════════ */
const CtaSection = styled.section`
  padding: 120px 32px; text-align: center; position: relative; overflow: hidden;
`;
const CtaBg = styled.div`
  position: absolute; inset: 0; pointer-events: none;
  background:
    radial-gradient(ellipse 60% 50% at 50% 50%, rgba(139,92,246,0.12), transparent 60%),
    radial-gradient(ellipse 40% 60% at 30% 40%, rgba(99,102,241,0.08), transparent 60%);
`;
const CtaInner = styled.div` position: relative; max-width: 700px; margin: 0 auto; `;
const CtaTitle = styled.h2`
  font-family: ${fonts.display}; font-size: clamp(32px, 4.5vw, 56px); font-weight: 500;
  line-height: 1.1; letter-spacing: -1.2px; margin-bottom: 24px;
`;
const CtaSubText = styled.p`
  font-size: ${fontSize.md}; color: ${colors.textSecondary}; margin-bottom: 36px; line-height: 1.6;
`;

export function CTASection({ onEnter }: { onEnter: () => void }) {
  return (
    <CtaSection>
      <CtaBg />
      <CtaInner>
        <CtaTitle>Start creating<br /><GradientText>something extraordinary</GradientText></CtaTitle>
        <CtaSubText>Join millions of creators using Google Flow to bring their wildest ideas to life. Free to start, no credit card required.</CtaSubText>
        <MagneticButton onClick={onEnter} style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          padding: '16px 40px', borderRadius: radius.capsule,
          background: '#fff', color: '#000', cursor: 'pointer', border: 'none',
          fontFamily: fonts.display, fontSize: fontSize.md, fontWeight: 500,
          boxShadow: '0 4px 32px rgba(139,92,246,0.3)',
        }}>
          Create with Google Flow
          <span className="material-symbols-rounded" style={{ fontSize: 18 }}>arrow_forward</span>
        </MagneticButton>
      </CtaInner>
    </CtaSection>
  );
}

/* ═══════════ 共享 Reveal ═══════════ */
export function useRevealSection<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVis(true); obs.disconnect(); } },
      { threshold: 0.08, rootMargin: '0px 0px -60px 0px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, vis };
}

export const RevealDiv = styled.div<{ $vis: boolean }>`
  opacity: ${(p) => (p.$vis ? 1 : 0)};
  transform: translateY(${(p) => (p.$vis ? 0 : '48px')});
  transition: opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1), transform 0.9s cubic-bezier(0.16, 1, 0.3, 1);
`;

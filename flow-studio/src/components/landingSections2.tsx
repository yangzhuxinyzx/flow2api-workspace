import styled, { keyframes } from 'styled-components';
import { colors, fonts, fontSize, radius } from '../styles/tokens';
import { GradientText, RevealDiv, useRevealSection } from './landingEnhancements';
import { SESSIONS } from './landingData';

/* ═══════════ Use Cases 使用场景 ═══════════ */
const USE_CASES = [
  { icon: 'movie', title: 'Filmmaking', desc: 'Prototype scenes, build storyboards, and generate cinematic clips with native audio — all before picking up a camera.' },
  { icon: 'campaign', title: 'Advertising', desc: 'Produce brand-ready spots, product mockups, and social cutdowns at a fraction of traditional production cost.' },
  { icon: 'music_video', title: 'Music Videos', desc: 'Sync visuals to sound. Generate performance footage, abstract sequences, and VJ-ready loops on demand.' },
  { icon: 'palette', title: 'Art & Design', desc: 'Explore mood boards, iterate on visual identity, and push the boundary between photography and illustration.' },
  { icon: 'school', title: 'Education', desc: 'Create engaging explainer videos, historical recreations, and scientific visualizations in minutes.' },
  { icon: 'share', title: 'Social Media', desc: 'Generate scroll-stopping content for every platform. Vertical, square, widescreen — one prompt, every aspect.' },
];

const UCSection = styled.section`
  padding: 120px 32px;
`;
const UCGrid = styled.div`
  max-width: 1200px; margin: 48px auto 0;
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px;
  @media (max-width: 900px) { grid-template-columns: repeat(2, 1fr); }
  @media (max-width: 600px) { grid-template-columns: 1fr; }
`;
const UC_GLOWS = [
  'rgba(99,102,241,0.5)',
  'rgba(6,182,212,0.5)',
  'rgba(236,72,153,0.5)',
  'rgba(139,92,246,0.5)',
  'rgba(245,158,11,0.5)',
  'rgba(16,185,129,0.5)',
];

const ucCardIn = keyframes`
  from { opacity: 0; transform: translateY(32px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const UCCard = styled.div<{ $i: number }>`
  position: relative; padding: 36px 28px;
  border-radius: 20px;
  background: rgba(255,255,255,0.025);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255,255,255,0.1);
  transition: all 0.5s cubic-bezier(0.16,1,0.3,1);
  overflow: hidden; cursor: pointer;
  animation: ${ucCardIn} 0.7s cubic-bezier(0.16,1,0.3,1) ${p => p.$i * 0.08}s both;

  /* gradient border on hover (via pseudo) */
  &::before {
    content: ''; position: absolute; inset: 0; border-radius: 20px;
    background: radial-gradient(circle at 0% 0%, ${p => UC_GLOWS[p.$i % UC_GLOWS.length].replace('0.5', '0.12')}, transparent 70%);
    opacity: 0; transition: opacity 0.5s;
  }
  /* shimmer sweep */
  &::after {
    content: ''; position: absolute; top: 0; left: -150%; width: 60%; height: 100%;
    background: linear-gradient(105deg, transparent, rgba(255,255,255,0.06), transparent);
    transition: left 0.7s cubic-bezier(0.16,1,0.3,1);
  }

  &:hover {
    transform: translateY(-6px);
    border-color: ${p => UC_GLOWS[p.$i % UC_GLOWS.length].replace('0.5', '0.35')};
    box-shadow:
      0 16px 48px ${p => UC_GLOWS[p.$i % UC_GLOWS.length].replace('0.5', '0.15')},
      0 0 0 1px ${p => UC_GLOWS[p.$i % UC_GLOWS.length].replace('0.5', '0.1')};
  }
  &:hover::before { opacity: 1; }
  &:hover::after { left: 140%; }
`;
const UCIcon = styled.div<{ $i: number }>`
  width: 48px; height: 48px; border-radius: 12px;
  background: ${p => UC_GLOWS[p.$i % UC_GLOWS.length].replace('0.5', '0.12')};
  border: 1px solid ${p => UC_GLOWS[p.$i % UC_GLOWS.length].replace('0.5', '0.25')};
  display: flex; align-items: center; justify-content: center;
  margin-bottom: 20px; color: #fff;
  box-shadow: 0 0 20px ${p => UC_GLOWS[p.$i % UC_GLOWS.length].replace('0.5', '0.15')};
  transition: all 0.4s;
`;
const UCTitle = styled.h3`
  font-family: ${fonts.display}; font-size: 20px; font-weight: 500; margin-bottom: 8px; color: #fff;
`;
const UCDesc = styled.p`
  font-size: ${fontSize.sm}; color: rgba(255,255,255,0.6); line-height: 1.6;
`;

export function UseCases() {
  const r = useRevealSection();
  return (
    <UCSection id="use-cases">
      <RevealDiv $vis={r.vis} ref={r.ref} style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ fontSize: fontSize.sm, color: 'rgba(255,255,255,0.4)', marginBottom: 8 }}>Use Cases</div>
        <h2 style={{ fontFamily: fonts.display, fontSize: 'clamp(28px,3.5vw,44px)', fontWeight: 500, lineHeight: 1.15, letterSpacing: '-0.8px' }}>
          Built for <GradientText>every creative workflow</GradientText>
        </h2>
      </RevealDiv>
      <UCGrid>
        {USE_CASES.map((u, i) => (
          <UCCard key={i} $i={i}>
            <UCIcon $i={i}><span className="material-symbols-rounded" style={{ fontSize: 22 }}>{u.icon}</span></UCIcon>
            <UCTitle>{u.title}</UCTitle>
            <UCDesc>{u.desc}</UCDesc>
          </UCCard>
        ))}
      </UCGrid>
    </UCSection>
  );
}

/* ═══════════ Creator Showcase 作品瀑布流 ═══════════ */
const CSSection = styled.section`
  padding: 120px 32px;
  background: rgba(255,255,255,0.01);
`;
const CSMasonry = styled.div`
  max-width: 1200px; margin: 48px auto 0;
  columns: 3; column-gap: 20px;
  @media (max-width: 900px) { columns: 2; }
  @media (max-width: 600px) { columns: 1; }
`;
const CSItem = styled.div`
  break-inside: avoid; margin-bottom: 20px;
  border-radius: ${radius.lg}; overflow: hidden;
  position: relative; cursor: pointer;
  border: 1px solid rgba(255,255,255,0.06);
  transition: all 0.4s;
  &:hover { border-color: rgba(255,255,255,0.2); transform: translateY(-2px); }
  img { width: 100%; display: block; transition: transform 0.6s; }
  &:hover img { transform: scale(1.05); }
  &::before {
    content: ''; position: absolute; inset: 0;
    background: linear-gradient(0deg, rgba(0,0,0,0.7) 0%, transparent 50%);
    z-index: 1; opacity: 0; transition: opacity 0.3s;
  }
  &:hover::before { opacity: 1; }
`;
const CSOverlay = styled.div`
  position: absolute; bottom: 0; left: 0; right: 0;
  padding: 20px; z-index: 2;
  opacity: 0; transform: translateY(10px);
  transition: all 0.3s 0.1s;
  ${CSItem}:hover & { opacity: 1; transform: translateY(0); }
`;
const CSTitle = styled.div`
  font-family: ${fonts.display}; font-size: 16px; font-weight: 500; color: #fff;
`;
const CSCreator = styled.div`
  font-size: ${fontSize.xs}; color: rgba(255,255,255,0.6); margin-top: 4px;
`;

// 用不同高度营造瀑布流效果
const heights = [280, 360, 240, 320, 400, 260];

export function CreatorShowcase() {
  const r = useRevealSection();
  return (
    <CSSection id="showcase">
      <RevealDiv $vis={r.vis} ref={r.ref} style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ fontSize: fontSize.sm, color: 'rgba(255,255,255,0.4)', marginBottom: 8 }}>Showcase</div>
        <h2 style={{ fontFamily: fonts.display, fontSize: 'clamp(28px,3.5vw,44px)', fontWeight: 500, lineHeight: 1.15, letterSpacing: '-0.8px' }}>
          Made with <GradientText>Google Flow</GradientText>
        </h2>
      </RevealDiv>
      <CSMasonry>
        {SESSIONS.map((s, i) => (
          <CSItem key={i}>
            <img src={s.poster} alt={s.title} loading="lazy" style={{ height: heights[i % heights.length], objectFit: 'cover' }} />
            <CSOverlay>
              <CSTitle>{s.title}</CSTitle>
              <CSCreator>{s.creator}</CSCreator>
            </CSOverlay>
          </CSItem>
        ))}
      </CSMasonry>
    </CSSection>
  );
}

/* ═══════════ Testimonials 用户评价 ═══════════ */
const QUOTES = [
  { quote: "Flow has completely transformed our pre-production pipeline. What used to take weeks of mood boarding and concept art now takes an afternoon.", author: 'Sarah Chen', role: 'Creative Director, Nexus Studios' },
  { quote: "The ability to iterate in natural language is a game changer. I can say 'make the lighting warmer' and see it instantly. It feels like talking to a DP.", author: 'Marcus Webb', role: 'Filmmaker & VFX Artist' },
  { quote: "We shipped a full ad campaign concept in 2 days. Our client thought we had a team of 10. It was just me and Flow.", author: 'Lila Torres', role: 'Founder, Studio Verge' },
];

const TSection = styled.section`
  padding: 120px 32px;
`;
const TGrid = styled.div`
  max-width: 1100px; margin: 56px auto 0;
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px;
  @media (max-width: 900px) { grid-template-columns: 1fr; }
`;
const TCard = styled.div`
  padding: 36px 32px;
  border-radius: ${radius.lg};
  background: linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0.01));
  border: 1px solid rgba(255,255,255,0.08);
  display: flex; flex-direction: column; gap: 20px;
  transition: all 0.4s;
  &:hover { border-color: rgba(192,132,252,0.2); transform: translateY(-3px); }
`;
const TQuoteMark = styled.div`
  font-family: ${fonts.display}; font-size: 48px; line-height: 1;
  color: rgba(192,132,252,0.4); margin-bottom: -12px;
`;
const TQuote = styled.p`
  font-size: ${fontSize.md}; line-height: 1.6; color: rgba(255,255,255,0.9);
  flex: 1;
`;
const TAuthor = styled.div`
  display: flex; align-items: center; gap: 12px;
  padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.06);
`;
const TAvatar = styled.div`
  width: 40px; height: 40px; border-radius: 50%;
  background: linear-gradient(135deg, #8b5cf6, #6366f1);
  display: flex; align-items: center; justify-content: center;
  font-weight: 600; font-size: 14px; color: #fff;
`;
const TName = styled.div` font-weight: 500; font-size: ${fontSize.sm}; `;
const TRole = styled.div` font-size: ${fontSize.xs}; color: ${colors.textSecondary}; `;

export function Testimonials() {
  const r = useRevealSection();
  return (
    <TSection id="testimonials">
      <RevealDiv $vis={r.vis} ref={r.ref} style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ fontSize: fontSize.sm, color: 'rgba(255,255,255,0.4)', marginBottom: 8 }}>Testimonials</div>
        <h2 style={{ fontFamily: fonts.display, fontSize: 'clamp(28px,3.5vw,44px)', fontWeight: 500, lineHeight: 1.15, letterSpacing: '-0.8px' }}>
          Loved by <GradientText>creators worldwide</GradientText>
        </h2>
      </RevealDiv>
      <TGrid>
        {QUOTES.map((t, i) => (
          <TCard key={i}>
            <TQuoteMark>"</TQuoteMark>
            <TQuote>{t.quote}</TQuote>
            <TAuthor>
              <TAvatar>{t.author.split(' ').map(w => w[0]).join('')}</TAvatar>
              <div>
                <TName>{t.author}</TName>
                <TRole>{t.role}</TRole>
              </div>
            </TAuthor>
          </TCard>
        ))}
      </TGrid>
    </TSection>
  );
}

/* ═══════════ Comparison 竞品对比 ═══════════ */
const COMPARE_ROWS = [
  { feature: 'Native audio generation', flow: true, a: true, b: false, c: false },
  { feature: 'Multimodal inputs (text + image + video)', flow: true, a: false, b: true, c: false },
  { feature: 'Natural language editing', flow: true, a: false, b: false, c: false },
  { feature: 'Custom tool builder', flow: true, a: false, b: false, c: false },
  { feature: 'AI Agent for creative planning', flow: true, a: false, b: false, c: false },
  { feature: '4K video output', flow: true, a: false, b: true, c: true },
  { feature: 'Integrated image + video + audio', flow: true, a: false, b: false, c: false },
  { feature: 'Scenebuilder for multi-shot sequences', flow: true, a: false, b: false, c: false },
];

const CompSection = styled.section`
  padding: 120px 32px;
`;
const CompTable = styled.div`
  max-width: 900px; margin: 48px auto 0;
  border-radius: ${radius.lg}; overflow: hidden;
  border: 1px solid rgba(255,255,255,0.1);
`;
const CompRow = styled.div<{ $head?: boolean }>`
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr 1fr;
  padding: 16px 24px;
  align-items: center;
  border-bottom: 1px solid rgba(255,255,255,0.06);
  background: ${(p) => (p.$head ? 'rgba(255,255,255,0.04)' : 'transparent')};
  font-size: ${fontSize.sm};
  &:last-child { border-bottom: none; }
  @media (max-width: 700px) { grid-template-columns: 2fr 1fr 1fr; font-size: ${fontSize.xs}; }
`;
const CompFeat = styled.div` color: ${colors.textSecondary}; `;
const CompVal = styled.div<{ $yes?: boolean; $brand?: boolean }>`
  text-align: center;
  font-weight: ${(p) => (p.$brand ? 600 : 400)};
  color: ${(p) => (p.$yes ? (p.$brand ? '#c084fc' : 'rgba(255,255,255,0.8)') : 'rgba(255,255,255,0.2)')};
`;

export function Comparison() {
  const r = useRevealSection();
  return (
    <CompSection id="comparison">
      <RevealDiv $vis={r.vis} ref={r.ref} style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ fontSize: fontSize.sm, color: 'rgba(255,255,255,0.4)', marginBottom: 8 }}>Comparison</div>
        <h2 style={{ fontFamily: fonts.display, fontSize: 'clamp(28px,3.5vw,44px)', fontWeight: 500, lineHeight: 1.15, letterSpacing: '-0.8px' }}>
          Why creators <GradientText>choose Flow</GradientText>
        </h2>
      </RevealDiv>
      <CompTable>
        <CompRow $head>
          <CompFeat>Feature</CompFeat>
          <CompVal $brand>Flow</CompVal>
          <CompVal>Runway</CompVal>
          <CompVal>Pika</CompVal>
          <CompVal>Sora</CompVal>
        </CompRow>
        {COMPARE_ROWS.map((row, i) => (
          <CompRow key={i}>
            <CompFeat>{row.feature}</CompFeat>
            <CompVal $yes={row.flow} $brand>{row.flow ? '✓' : '—'}</CompVal>
            <CompVal $yes={row.a}>{row.a ? '✓' : '—'}</CompVal>
            <CompVal $yes={row.b}>{row.b ? '✓' : '—'}</CompVal>
            <CompVal $yes={row.c}>{row.c ? '✓' : '—'}</CompVal>
          </CompRow>
        ))}
      </CompTable>
    </CompSection>
  );
}

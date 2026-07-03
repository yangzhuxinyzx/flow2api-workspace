import { useState, useRef, useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import { colors, fonts, fontSize, radius } from '../styles/tokens';
import {
  MEDIA, TOOLS, SESSIONS, CAPABILITIES, PRICING, FAQ_ITEMS, SOCIAL_ICONS, NAV_ITEMS,
  type ToolEntry, type SessionEntry,
} from './landingData';
import {
  SplitText, GradientText, ScrollProgress, CursorGlow, MagneticButton,
  StatBand, HowItWorks, CTASection,
} from './landingEnhancements';
import { UseCases, CreatorShowcase, Testimonials, Comparison } from './landingSections2';

const Icon = ({ name, ...rest }: { name: string } & React.HTMLAttributes<HTMLSpanElement>) => (
  <span className="material-symbols-rounded" {...rest}>{name}</span>
);
const SvgIcon = ({ path, size = 18 }: { path: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor"><path d={path} /></svg>
);

/* ═══════════ 动画 keyframes ═══════════ */
const marquee = keyframes`
  from { transform: translateX(0); }
  to   { transform: translateX(-33.333%); }
`;
const scrollHint = keyframes`
  0%, 100% { transform: translateY(0); opacity: 0.5; }
  50%      { transform: translateY(8px); opacity: 1; }
`;
const capFadeIn = keyframes`
  from { opacity: 0; transform: translateY(20px); }
  to   { opacity: 1; transform: translateY(0); }
`;

/* ═══════════ Hook: 滚动渐入 ═══════════ */
function useReveal<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVis(true); obs.disconnect(); } },
      { threshold: 0.08 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, vis };
}

/* ═══════════ 滚动到锚点 ═══════════ */
const scrollTo = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
};

/* ═══════════ 通用渐入容器 ═══════════ */
const Reveal = styled.div<{ $vis: boolean }>`
  opacity: ${(p) => (p.$vis ? 1 : 0)};
  transform: translateY(${(p) => (p.$vis ? 0 : '48px')});
  transition: opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1), transform 0.9s cubic-bezier(0.16, 1, 0.3, 1);
`;

/* ═══════════ Shell ═══════════ */
const Shell = styled.div`
  background: ${colors.bg};
  color: ${colors.textPrimary};
  font-family: ${fonts.text};
  scroll-behavior: smooth;
`;

/* ═══════════ Header ═══════════ */
const Header = styled.header`
  position: fixed;
  top: 0; left: 0; right: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  padding: 16px 32px;
  backdrop-filter: blur(12px);
  background: rgba(0, 0, 0, 0.4);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
`;
const Logo = styled.div`
  font-family: ${fonts.display};
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.3px;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
`;
const Nav = styled.nav`
  display: flex;
  gap: 24px;
  margin: 0 auto;
`;
const NavLink = styled.button`
  font-size: ${fontSize.sm};
  color: ${colors.textSecondary};
  transition: color 0.2s;
  &:hover { color: ${colors.textPrimary}; }
`;
const HeaderRight = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;
const SocialRow = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
`;
const SocialBtn = styled.a`
  width: 32px; height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: ${colors.textSecondary};
  transition: all 0.2s;
  &:hover { color: ${colors.textPrimary}; background: rgba(255, 255, 255, 0.08); }
`;
const SignInBtn = styled.button`
  padding: 8px 20px;
  border-radius: ${radius.capsule};
  background: rgba(255, 255, 255, 0.9);
  color: #000;
  font-size: ${fontSize.sm};
  font-weight: 600;
  transition: all 0.2s;
  &:hover { background: #fff; transform: scale(1.03); }
`;
const Avatar = styled.div`
  width: 32px; height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4285f4, #9b72cb);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
`;

/* ═══════════ Hero ═══════════ */
const HeroSection = styled.section`
  position: relative;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  overflow: hidden;
`;
const HeroVideo = styled.video`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: 0;
  filter: brightness(0.45);
`;
const HeroOverlay = styled.div`
  position: absolute;
  inset: 0;
  z-index: 1;
  background: radial-gradient(ellipse at center, transparent 0%, rgba(0, 0, 0, 0.5) 70%, rgba(0, 0, 0, 0.9) 100%);
`;
const HeroContent = styled.div`
  position: relative;
  z-index: 2;
  max-width: 860px;
  padding: 0 24px;
`;
const HeroTitle = styled.h1`
  font-family: ${fonts.display};
  font-size: clamp(32px, 5.2vw, 60px);
  font-weight: 500;
  line-height: 1.1;
  letter-spacing: -1.2px;
  margin-bottom: 32px;
  text-shadow: 0 2px 40px rgba(0, 0, 0, 0.5);
`;
const HeroSub = styled.div`
  margin-top: 20px;
  font-size: ${fontSize.sm};
  color: rgba(255, 255, 255, 0.6);
`;
const HeroLink = styled.a`
  color: rgba(255, 255, 255, 0.6);
  text-decoration: underline;
  cursor: pointer;
  transition: color 0.2s;
  &:hover { color: #fff; }
`;
const ScrollHint = styled.div`
  position: absolute;
  bottom: 32px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
  color: rgba(255, 255, 255, 0.5);
  animation: ${scrollHint} 2s ease-in-out infinite;
  cursor: pointer;
`;
const Disclaimer = styled.div`
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.25);
  white-space: nowrap;
`;

/* ═══════════ Section 通用 ═══════════ */
const Section = styled.section`
  position: relative;
  padding: 96px 32px;
`;
const SectionInner = styled.div`
  max-width: 1200px;
  margin: 0 auto;
`;
const SectionLabel = styled.div`
  font-size: ${fontSize.sm};
  color: rgba(255, 255, 255, 0.4);
  margin-bottom: 8px;
  letter-spacing: 0.5px;
`;
const SectionTitle = styled.h2`
  font-family: ${fonts.display};
  font-size: clamp(28px, 3.5vw, 44px);
  font-weight: 500;
  line-height: 1.15;
  letter-spacing: -0.8px;
  margin-bottom: 16px;
`;
const SectionDesc = styled.p`
  font-size: ${fontSize.md};
  color: ${colors.textSecondary};
  max-width: 680px;
  line-height: 1.5;
  margin-bottom: 48px;
`;

/* ═══════════ Models 轮播 ═══════════ */
const MarqueeWrap = styled.div`
  overflow: hidden;
  position: relative;
  mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
`;
const MarqueeTrack = styled.div`
  display: flex;
  gap: 24px;
  width: max-content;
  animation: ${marquee} 45s linear infinite;
  &:hover { animation-play-state: paused; }
`;
const ModelCard = styled.div`
  width: 380px;
  flex-shrink: 0;
  border-radius: ${radius.lg};
  overflow: hidden;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition: border-color 0.3s, transform 0.3s;
  &:hover { border-color: rgba(255, 255, 255, 0.2); transform: translateY(-4px); }
`;
const ModelMedia = styled.div`
  aspect-ratio: 16 / 10;
  overflow: hidden;
  position: relative;
  video, img {
    width: 100%; height: 100%;
    object-fit: cover;
    display: block;
  }
`;
const ModelBody = styled.div`
  padding: 20px 24px;
`;
const ModelName = styled.h3`
  font-family: ${fonts.display};
  font-size: 20px;
  font-weight: 500;
  margin-bottom: 8px;
`;
const ModelDesc = styled.p`
  font-size: ${fontSize.sm};
  color: ${colors.textSecondary};
  line-height: 1.5;
`;

/* ═══════════ Capabilities ═══════════ */
const CapSlide = styled.div<{ $vis: boolean }>`
  max-width: 680px;
  animation: ${(p) => (p.$vis ? capFadeIn : 'none')} 0.6s cubic-bezier(0.16, 1, 0.3, 1);
`;
const CapTag = styled.div`
  display: inline-block;
  padding: 4px 12px;
  border-radius: ${radius.capsule};
  background: rgba(255, 255, 255, 0.08);
  font-size: ${fontSize.xs};
  color: ${colors.textSecondary};
  margin-bottom: 16px;
`;
const CapTitle = styled.h3`
  font-family: ${fonts.display};
  font-size: clamp(24px, 3vw, 36px);
  font-weight: 500;
  margin-bottom: 16px;
`;
const CapDesc = styled.p`
  font-size: ${fontSize.md};
  color: ${colors.textSecondary};
  line-height: 1.6;
`;
const CapDots = styled.div`
  display: flex;
  gap: 8px;
  margin-top: 40px;
`;
const CapDot = styled.button<{ $active?: boolean }>`
  width: 8px; height: 8px;
  border-radius: 50%;
  background: ${(p) => (p.$active ? '#fff' : 'rgba(255,255,255,0.2)')};
  transition: all 0.3s;
  ${(p) => p.$active && 'width: 24px; border-radius: 4px;'}
`;

/* ═══════════ Tools ═══════════ */
const ToolGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 20px;
`;
const ToolCard = styled.div`
  border-radius: ${radius.lg};
  overflow: hidden;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  cursor: pointer;
  &:hover { border-color: rgba(255, 255, 255, 0.2); transform: translateY(-4px); box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4); }
`;
const ToolMedia = styled.div`
  aspect-ratio: 16 / 10;
  overflow: hidden;
  img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.4s; }
  ${ToolCard}:hover & img { transform: scale(1.05); }
`;
const ToolBody = styled.div`
  padding: 16px 18px;
  display: flex;
  gap: 12px;
  align-items: flex-start;
`;
const ToolAuthorImg = styled.img`
  width: 28px; height: 28px;
  border-radius: 50%;
  flex-shrink: 0;
`;
const ToolInfo = styled.div`
  flex: 1;
  min-width: 0;
`;
const ToolName = styled.div`
  font-size: ${fontSize.sm};
  font-weight: 500;
  margin-bottom: 2px;
`;
const ToolAuthor = styled.div`
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  margin-bottom: 6px;
`;
const ToolDesc = styled.div`
  font-size: ${fontSize.xs};
  color: ${colors.textSecondary};
  line-height: 1.4;
`;

/* ═══════════ Sessions ═══════════ */
const SessionCard = styled.div`
  width: 360px;
  flex-shrink: 0;
  border-radius: ${radius.lg};
  overflow: hidden;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition: all 0.3s;
  &:hover { border-color: rgba(255, 255, 255, 0.2); }
`;
const SessionMedia = styled.div`
  aspect-ratio: 16 / 10;
  overflow: hidden;
  position: relative;
  video, img { width: 100%; height: 100%; object-fit: cover; display: block; }
  video { opacity: 0; transition: opacity 0.4s; }
  ${SessionCard}:hover & video { opacity: 1; }
  ${SessionCard}:hover & img { opacity: 0; }
`;
const SessionBody = styled.div`
  padding: 20px 24px;
`;
const SessionTitle = styled.h3`
  font-family: ${fonts.display};
  font-size: 18px;
  font-weight: 500;
  margin-bottom: 8px;
`;
const SessionDesc = styled.p`
  font-size: ${fontSize.xs};
  color: ${colors.textSecondary};
  line-height: 1.5;
  margin-bottom: 12px;
`;
const SessionCreator = styled.div`
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
`;

/* ═══════════ Pricing ═══════════ */
const PriceGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
`;
const PriceCard = styled.div<{ $highlight?: boolean }>`
  padding: 28px 24px;
  border-radius: ${radius.lg};
  background: ${(p) => (p.$highlight ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.02)')};
  border: 1px solid ${(p) => (p.$highlight ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.08)')};
  transition: all 0.3s;
  &:hover { border-color: rgba(255, 255, 255, 0.25); transform: translateY(-2px); }
`;
const PriceName = styled.div`
  font-size: ${fontSize.sm};
  color: ${colors.textSecondary};
  margin-bottom: 8px;
`;
const PriceValue = styled.div`
  font-family: ${fonts.display};
  font-size: 28px;
  font-weight: 500;
  margin-bottom: 4px;
`;
const PriceCredits = styled.div`
  font-size: ${fontSize.xs};
  color: ${colors.textSecondary};
  margin-bottom: 20px;
`;
const PriceFeat = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;
const PriceFeatItem = styled.li`
  font-size: ${fontSize.xs};
  color: ${colors.textSecondary};
  display: flex;
  align-items: flex-start;
  gap: 6px;
  &::before { content: '✓'; color: rgba(255, 255, 255, 0.4); flex-shrink: 0; }
`;

/* ═══════════ FAQ ═══════════ */
const FaqList = styled.div`
  max-width: 760px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;
const FaqItem = styled.div`
  border-radius: ${radius.md};
  overflow: hidden;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
`;
const FaqQ = styled.button`
  width: 100%;
  text-align: left;
  padding: 20px 24px;
  font-size: ${fontSize.md};
  font-weight: 500;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: color 0.2s;
  &:hover { color: rgba(255, 255, 255, 0.8); }
`;
const FaqA = styled.div<{ $open: boolean }>`
  max-height: ${(p) => (p.$open ? '300px' : '0')};
  overflow: hidden;
  transition: max-height 0.4s cubic-bezier(0.16, 1, 0.3, 1);
`;
const FaqAText = styled.div`
  padding: 0 24px 20px;
  font-size: ${fontSize.sm};
  color: ${colors.textSecondary};
  line-height: 1.6;
`;

/* ═══════════ Footer ═══════════ */
const Footer = styled.footer`
  padding: 48px 32px 32px;
  text-align: center;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
`;
const FooterText = styled.div`
  font-size: 11px;
  color: rgba(255, 255, 255, 0.3);
  margin-top: 16px;
`;

/* ═══════════ 组件 ═══════════ */
export default function Landing({ onEnter }: { onEnter: () => void }) {
  const [capIdx, setCapIdx] = useState(0);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);

  // Landing 需要页面可滚动（GlobalStyle 设了 body overflow:hidden 给 Workbench 用）
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'auto';
    return () => { document.body.style.overflow = prev; };
  }, []);
  const modelsR = useReveal();
  const capsR = useReveal();
  const toolsR = useReveal();
  const sessionsR = useReveal();
  const pricingR = useReveal();
  const faqR = useReveal();

  // Capabilities 自动轮播
  useEffect(() => {
    const t = setInterval(() => setCapIdx((i) => (i + 1) % CAPABILITIES.length), 5000);
    return () => clearInterval(t);
  }, []);

  const tripled = <T,>(arr: T[]) => [...arr, ...arr, ...arr];

  return (
    <Shell>
      <ScrollProgress />
      <CursorGlow />
      {/* ===== Header ===== */}
      <Header>
        <Logo onClick={() => scrollTo('hero')}>
          <Icon name="movie_filter" style={{ fontSize: 22, color: '#8b5cf6' }} />
          Google Flow
        </Logo>
        <Nav>
          {NAV_ITEMS.map((n) => (
            <NavLink key={n.id} onClick={() => scrollTo(n.id)}>{n.label}</NavLink>
          ))}
        </Nav>
        <HeaderRight>
          <SocialRow>
            <SocialBtn href="#" aria-label="X"><SvgIcon path={SOCIAL_ICONS.x} /></SocialBtn>
            <SocialBtn href="#" aria-label="Instagram"><SvgIcon path={SOCIAL_ICONS.instagram} /></SocialBtn>
            <SocialBtn href="#" aria-label="Discord"><SvgIcon path={SOCIAL_ICONS.discord} /></SocialBtn>
          </SocialRow>
          <SignInBtn>Sign in</SignInBtn>
          <Avatar title="PRO 账号" onClick={onEnter}>Y</Avatar>
        </HeaderRight>
      </Header>

      {/* ===== Hero ===== */}
      <HeroSection id="hero">
        <HeroVideo autoPlay muted loop playsInline poster={MEDIA.heroPoster}>
          <source src={MEDIA.heroVideo} type="video/mp4" />
        </HeroVideo>
        <HeroOverlay />
        <HeroContent>
          <HeroTitle>
            <SplitText text="Your AI creative studio built with Google's" />
            <br />
            <GradientText><SplitText text="advanced generative models." delay={1.2} /></GradientText>
          </HeroTitle>
          <MagneticButton
            onClick={onEnter}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '14px 36px', borderRadius: radius.capsule,
              background: '#fff', color: '#000',
              fontFamily: fonts.display, fontSize: fontSize.md, fontWeight: 500,
              boxShadow: '0 4px 24px rgba(255,255,255,0.15)',
              cursor: 'pointer', border: 'none',
            }}
          >
            Create with Google Flow
            <Icon name="arrow_forward" style={{ fontSize: 18 }} />
          </MagneticButton>
          <HeroSub>
            <HeroLink>Explore Google AI Subscriptions</HeroLink>
            {' · '}
            <HeroLink>See FAQ</HeroLink>
          </HeroSub>
        </HeroContent>
        <ScrollHint onClick={() => scrollTo('models')}>
          <Icon name="keyboard_arrow_down" style={{ fontSize: 32 }} />
        </ScrollHint>
        <Disclaimer>Features may vary by Google AI subscription tier, platform (web vs. mobile), and region. 18+.</Disclaimer>
      </HeroSection>

      {/* ===== Stats ===== */}
      <StatBand />

      {/* ===== Models ===== */}
      <Section id="models">
        <SectionInner>
          <Reveal $vis={modelsR.vis} ref={modelsR.ref}>
            <SectionLabel>Our Models</SectionLabel>
            <SectionTitle>Unlock your<br />best creative work</SectionTitle>
            <SectionDesc>
              Google Flow collaborates with creatives at every stage, from idea to execution—all using Google's advanced generative models.
            </SectionDesc>
          </Reveal>
        </SectionInner>
        <Reveal $vis={modelsR.vis}>
          <MarqueeWrap>
            <MarqueeTrack>
              {tripled([
                { type: 'video', src: MEDIA.omniVideo, name: 'Gemini Omni', desc: 'Create and edit videos from any input reference — real or generated. Omni is a leap forward in world understanding, multimodality, and conversational editing.' },
                { type: 'image', src: MEDIA.nanoImg, name: 'Nano Banana', desc: 'Powerful image generation and precise editing control. Our image models excel at subject consistency, text rendering, enhanced reasoning, and much more.' },
                { type: 'video', src: MEDIA.veoVideo, name: 'Veo 3.1', desc: 'Veo delivers expanded creative controls, native audio, and quality videos. It excels in physics, realism and prompt adherence.' },
              ]).map((m, i) => (
                <ModelCard key={i}>
                  <ModelMedia>
                    {m.type === 'video' ? (
                      <video autoPlay muted loop playsInline src={m.src} />
                    ) : (
                      <img src={m.src} alt={m.name} loading="lazy" />
                    )}
                  </ModelMedia>
                  <ModelBody>
                    <ModelName>{m.name}</ModelName>
                    <ModelDesc>{m.desc}</ModelDesc>
                  </ModelBody>
                </ModelCard>
              ))}
            </MarqueeTrack>
          </MarqueeWrap>
        </Reveal>
      </Section>

      {/* ===== Creator Showcase ===== */}
      <CreatorShowcase />

      {/* ===== Capabilities ===== */}
      <Section id="capabilities">
        <SectionInner>
          <Reveal $vis={capsR.vis} ref={capsR.ref}>
            <SectionLabel>Capabilities</SectionLabel>
            <SectionTitle>Plan, create, and refine<br />all in one place</SectionTitle>
          </Reveal>
          <CapSlide $vis={true} key={capIdx}>
            <CapTag>{CAPABILITIES[capIdx].tag}</CapTag>
            <CapTitle>{CAPABILITIES[capIdx].title}</CapTitle>
            <CapDesc>{CAPABILITIES[capIdx].desc}</CapDesc>
          </CapSlide>
          <CapDots>
            {CAPABILITIES.map((_, i) => (
              <CapDot key={i} $active={i === capIdx} onClick={() => setCapIdx(i)} />
            ))}
          </CapDots>
        </SectionInner>
      </Section>

      {/* ===== How It Works ===== */}
      <HowItWorks />

      {/* ===== Use Cases ===== */}
      <UseCases />

      {/* ===== Tools ===== */}
      <Section id="tools">
        <SectionInner>
          <Reveal $vis={toolsR.vis} ref={toolsR.ref}>
            <SectionLabel>Tools</SectionLabel>
            <SectionTitle>Create tools using<br />natural language</SectionTitle>
            <SectionDesc>
              Build tools for your specific creative workflows. From creative tasks, like designing video effects, to hand drawn animations, to layering, you can build, share and remix tools directly in Google Flow.
            </SectionDesc>
          </Reveal>
          <ToolGrid>
            {TOOLS.map((t: ToolEntry, i) => (
              <ToolCard key={i}>
                <ToolMedia>
                  <img src={`/gstatic/landing_applets__media__${t.media}.png`} alt={t.name} loading="lazy" />
                </ToolMedia>
                <ToolBody>
                  <ToolAuthorImg src={`/gstatic/landing_applets__author_image__${t.authorImg}.png`} alt={t.author} loading="lazy" />
                  <ToolInfo>
                    <ToolName>{t.name}</ToolName>
                    <ToolAuthor>by {t.author}</ToolAuthor>
                    <ToolDesc>{t.desc}</ToolDesc>
                  </ToolInfo>
                </ToolBody>
              </ToolCard>
            ))}
          </ToolGrid>
        </SectionInner>
      </Section>

      {/* ===== Sessions ===== */}
      <Section id="sessions">
        <SectionInner>
          <Reveal $vis={sessionsR.vis} ref={sessionsR.ref}>
            <SectionLabel>Flow Sessions</SectionLabel>
            <SectionTitle>Flow Sessions</SectionTitle>
            <SectionDesc>
              Flow Sessions is an artist program that invites a select group of boundary-pushing creatives to experiment with Google Flow, collaborate directly with Google, and bring a passion project to life.
            </SectionDesc>
          </Reveal>
        </SectionInner>
        <Reveal $vis={sessionsR.vis}>
          <MarqueeWrap>
            <MarqueeTrack style={{ animationDuration: '60s' }}>
              {tripled(SESSIONS).map((s: SessionEntry, i) => (
                <SessionCard key={i}>
                  <SessionMedia>
                    <img src={s.poster} alt={s.title} loading="lazy" />
                    <video muted loop playsInline preload="none" poster={s.poster} src={s.video} />
                  </SessionMedia>
                  <SessionBody>
                    <SessionTitle>{s.title}</SessionTitle>
                    <SessionDesc>{s.desc}</SessionDesc>
                    <SessionCreator>Created by {s.creator} · {s.role}</SessionCreator>
                  </SessionBody>
                </SessionCard>
              ))}
            </MarqueeTrack>
          </MarqueeWrap>
        </Reveal>
      </Section>

      {/* ===== Testimonials ===== */}
      <Testimonials />

      {/* ===== Comparison ===== */}
      <Comparison />

      {/* ===== Pricing ===== */}
      <Section id="pricing">
        <SectionInner>
          <Reveal $vis={pricingR.vis} ref={pricingR.ref}>
            <SectionLabel>Pricing</SectionLabel>
            <SectionTitle>Try Google Flow free<br />or upgrade for more</SectionTitle>
            <SectionDesc>Try Google Flow free of charge or upgrade to one of our plans below.</SectionDesc>
          </Reveal>
          <Reveal $vis={pricingR.vis}>
            <PriceGrid>
              {PRICING.map((p, i) => (
                <PriceCard key={i} $highlight={p.note === 'Most popular'}>
                  <PriceName>{p.name}</PriceName>
                  <PriceValue>{p.price}</PriceValue>
                  <PriceCredits>{p.credits}</PriceCredits>
                  <PriceFeat>
                    {p.features.map((f, j) => <PriceFeatItem key={j}>{f}</PriceFeatItem>)}
                  </PriceFeat>
                </PriceCard>
              ))}
            </PriceGrid>
          </Reveal>
        </SectionInner>
      </Section>

      {/* ===== FAQ ===== */}
      <Section id="faq">
        <SectionInner>
          <Reveal $vis={faqR.vis} ref={faqR.ref}>
            <SectionLabel>FAQ</SectionLabel>
            <SectionTitle>Questions?</SectionTitle>
          </Reveal>
          <Reveal $vis={faqR.vis}>
            <FaqList>
              {FAQ_ITEMS.map((item, i) => (
                <FaqItem key={i}>
                  <FaqQ onClick={() => setFaqOpen(faqOpen === i ? null : i)}>
                    {item.q}
                    <Icon name={faqOpen === i ? 'remove' : 'add'} style={{ fontSize: 18, opacity: 0.6 }} />
                  </FaqQ>
                  <FaqA $open={faqOpen === i}>
                    <FaqAText>{item.a}</FaqAText>
                  </FaqA>
                </FaqItem>
              ))}
            </FaqList>
          </Reveal>
        </SectionInner>
      </Section>

      {/* ===== CTA ===== */}
      <CTASection onEnter={onEnter} />

      {/* ===== Footer ===== */}
      <Footer>
        <SocialRow style={{ justifyContent: 'center' }}>
          <SocialBtn href="#" aria-label="X"><SvgIcon path={SOCIAL_ICONS.x} /></SocialBtn>
          <SocialBtn href="#" aria-label="Instagram"><SvgIcon path={SOCIAL_ICONS.instagram} /></SocialBtn>
          <SocialBtn href="#" aria-label="Discord"><SvgIcon path={SOCIAL_ICONS.discord} /></SocialBtn>
        </SocialRow>
        <FooterText>Disclaimer: AI outputs may be offensive or inaccurate. Features may vary by region. 18+.</FooterText>
      </Footer>
    </Shell>
  );
}

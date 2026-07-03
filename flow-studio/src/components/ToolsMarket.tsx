import { useState } from 'react';
import styled from 'styled-components';
import { colors, fonts, fontSize, radius, transition, space } from '../styles/tokens';

/* ---------- mock applets（扒自 Flow Tools 市场） ---------- */
interface Applet {
  name: string;
  by: string;
  desc: string;
  category: 'Image' | 'Video' | 'Prompting' | 'Experimental';
}
const APPLETS: Applet[] = [
  { name: 'Simple Sketch', by: 'Google', desc: '把任何草图变成风格化图像', category: 'Image' },
  { name: 'Scene Explorer', by: 'Google', desc: '基于初始场景探索视觉', category: 'Image' },
  { name: 'Mockup', by: 'Google', desc: '把图像合成到不同环境', category: 'Image' },
  { name: 'Image Editor', by: 'Google', desc: '变换物体、加文字、调整尺寸', category: 'Image' },
  { name: 'Shot Explorer', by: 'Google', desc: '从新角度看你的场景', category: 'Image' },
  { name: 'Mask Magic', by: 'Arden Schager', desc: '用分割做选择性图像编辑', category: 'Image' },
  { name: 'Shader Effects', by: 'Google', desc: '给媒体加可定制滤镜', category: 'Video' },
  { name: 'Type Overlays', by: 'Google', desc: '给视频加动画文字', category: 'Video' },
  { name: 'pixelBento', by: 'László Gaal', desc: '加 lo-fi、故障等后处理', category: 'Video' },
  { name: 'Transition Machine', by: 'Scotch Johnson', desc: '生成视频间无缝转场', category: 'Video' },
  { name: 'Video Resizer', by: 'Google', desc: '把视频转成任意比例', category: 'Video' },
  { name: 'Character X-Ray', by: 'MetaPuppet', desc: '发展角色和背景故事', category: 'Prompting' },
  { name: 'Storyboard Studio', by: 'Google', desc: '写剧本、建卡司、画分镜', category: 'Prompting' },
  { name: 'Prompt Tree', by: 'Scotch Johnson', desc: '分支结构组织 prompt', category: 'Prompting' },
  { name: 'Frame Deconstructor', by: 'Shashwath Santosh', desc: '解构视频成 3D 雕塑', category: 'Experimental' },
  { name: 'DepthWarp 4D', by: 'Sam Lawton', desc: '在新维度看视频', category: 'Experimental' },
  { name: 'Scout360', by: 'PJ Ace', desc: '从图像捕捉 360° 环境', category: 'Experimental' },
  { name: '3D Face Swap', by: 'Google', desc: '换脸到虚拟角色', category: 'Experimental' },
];
const CATEGORIES = ['Image', 'Video', 'Prompting', 'Experimental'] as const;

/* ---------- 样式 ---------- */
const Icon = ({ name, ...rest }: { name: string } & React.HTMLAttributes<HTMLSpanElement>) => (
  <span className="material-symbols-rounded" {...rest}>{name}</span>
);

const Wrap = styled.div`
  height: 100%;
  overflow: auto;
  display: flex;
  flex-direction: column;
`;
const Header = styled.div`
  display: flex;
  align-items: center;
  gap: ${space.md};
  padding: ${space.lg} ${space.xl};
  border-bottom: 1px solid ${colors.surface.a10};
`;
const BackBtn = styled.button`
  width: 40px; height: 40px;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: ${radius.capsule};
  color: ${colors.textSecondary};
  transition: ${transition.state};
  &:hover { background: ${colors.surface.a10}; color: ${colors.textPrimary}; }
`;
const Title = styled.h1`
  font-family: ${fonts.display};
  font-size: 22px;
  font-weight: 500;
  flex: 1;
`;
const Tabs = styled.div`display: flex; gap: 4px;`;
const Tab = styled.button<{ $active?: boolean }>`
  padding: 8px 16px;
  border-radius: ${radius.capsule};
  background: ${(p) => (p.$active ? colors.surface.a15 : 'transparent')};
  color: ${(p) => (p.$active ? colors.textPrimary : colors.textSecondary)};
  font-size: ${fontSize.sm};
  font-weight: 500;
  transition: ${transition.state};
  &:hover { background: ${colors.surface.a10}; }
`;
const CreateToolBtn = styled.button`
  display: inline-flex; align-items: center; gap: 6px;
  padding: 8px 16px;
  border-radius: ${radius.capsule};
  background: ${colors.surface.a15};
  color: ${colors.textPrimary};
  font-size: ${fontSize.sm};
  font-weight: 500;
  transition: ${transition.state};
  &:hover { background: ${colors.surface.a25}; }
`;

const Content = styled.div`
  padding: ${space.xl};
  display: flex;
  flex-direction: column;
  gap: ${space.xl};
`;
const SectionTitle = styled.h2`
  font-family: ${fonts.display};
  font-size: ${fontSize.md};
  font-weight: 500;
  color: ${colors.textPrimary};
  margin-bottom: ${space.md};
`;
const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: ${space.md};
`;
const Card = styled.div`
  background: ${colors.card};
  border: 1px solid ${colors.surface.a10};
  border-radius: ${radius.lg};
  overflow: hidden;
  transition: ${transition.hover};
  cursor: pointer;
  &:hover {
    transform: translateY(-2px);
    border-color: ${colors.surface.a25};
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
  }
`;
const Preview = styled.div`
  aspect-ratio: 16 / 10;
  background: linear-gradient(135deg, ${colors.surface.a10}, ${colors.surface.a25});
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${colors.textSecondary};
`;
const CardBody = styled.div`
  padding: ${space.md};
  display: flex;
  flex-direction: column;
  gap: 4px;
`;
const CardTitle = styled.div`
  font-size: ${fontSize.sm};
  font-weight: 500;
  color: ${colors.textPrimary};
`;
const CardBy = styled.div`
  font-size: ${fontSize.xs};
  color: ${colors.textSecondary};
`;
const CardDesc = styled.div`
  font-size: ${fontSize.xs};
  color: ${colors.textSecondary};
  line-height: 1.4;
  margin-top: 4px;
`;

/* ---------- 组件 ---------- */
export default function ToolsMarket({ onBack }: { onBack?: () => void }) {
  const [tab, setTab] = useState<'Discover' | 'My Tools'>('Discover');
  const [toastMsg, setToastMsg] = useState('');
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2500);
  };

  return (
    <Wrap>
      <Header>
        <BackBtn onClick={onBack} title="返回">
          <Icon name="arrow_back" />
        </BackBtn>
        <Title>Explore Tools</Title>
        <Tabs>
          <Tab $active={tab === 'Discover'} onClick={() => setTab('Discover')}>Discover</Tab>
          <Tab $active={tab === 'My Tools'} onClick={() => setTab('My Tools')}>My Tools</Tab>
        </Tabs>
        <CreateToolBtn onClick={() => showToast('工具编辑器开发中')}>
          <Icon name="add" style={{ fontSize: 16 }} />
          Create Tool
        </CreateToolBtn>
      </Header>

      <Content>
        {tab === 'Discover' ? (
          CATEGORIES.map((cat) => (
            <div key={cat}>
              <SectionTitle>{cat}</SectionTitle>
              <Grid>
                {APPLETS.filter((a) => a.category === cat).map((a) => (
                  <Card key={a.name} onClick={() => showToast(`${a.name} — ${a.desc}`)}>
                    <Preview>
                      <Icon name="apps" style={{ fontSize: 40, opacity: 0.5 }} />
                    </Preview>
                    <CardBody>
                      <CardTitle>{a.name}</CardTitle>
                      <CardBy>by {a.by}</CardBy>
                      <CardDesc>{a.desc}</CardDesc>
                    </CardBody>
                  </Card>
                ))}
              </Grid>
            </div>
          ))
        ) : (
          <div style={{ padding: '40px', textAlign: 'center', color: colors.textSecondary }}>
            <Icon name="build" style={{ fontSize: 48, opacity: 0.4 }} />
            <div style={{ marginTop: 12 }}>还没有自定义工具</div>
            <div style={{ fontSize: fontSize.xs, marginTop: 4 }}>
              点 Create Tool 创建你的第一个工具
            </div>
          </div>
        )}
      </Content>

      {toastMsg && (
        <div style={{
          position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
          background: colors.cardRaised, border: `1px solid ${colors.surface.a15}`,
          borderRadius: 12, padding: '10px 18px', fontSize: fontSize.sm,
          color: colors.textPrimary, backdropFilter: 'blur(20px)',
          boxShadow: '0 4px 24px rgba(0,0,0,0.5)', zIndex: 200, maxWidth: 400,
        }}>
          {toastMsg}
        </div>
      )}
    </Wrap>
  );
}

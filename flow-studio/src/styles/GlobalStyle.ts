// 全局样式 + 14 个 keyframes（扒自 Flow _app bundle）
import { createGlobalStyle, keyframes } from 'styled-components';
import { colors, fonts, fontSize } from './tokens';

// === 14 个 keyframes（对应 Flow 的动画定义）===

// ① 生成中 tile 脉动（opacity 1→0.2→1）
export const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.2; }
`;

// ② 进度条填充
export const progress = keyframes`
  0% { width: 0%; }
  100% { width: 100%; }
`;

// ③ spinner 旋转（0.6s / 3.5s 两档）
export const spinner = keyframes`
  100% { transform: rotate(360deg); }
`;

// ④ 进出场：从上滑入 + 缩放 + 淡入（toast/面板）
export const slideUpScale = keyframes`
  0% { opacity: 0; transform: translateY(-8px) scale(0.9); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
`;

// ⑤ 下拉：从上滑入 + 淡入（菜单/tooltip）
export const slideDown = keyframes`
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
`;

// ⑥ shimmer 横扫（loading 骨架）
export const shimmer = keyframes`
  from { transform: translateX(-100%); }
  to { transform: translateX(100%); }
`;

// ⑦ 渐变背景流动（配 background-size:400% 400%）
export const gradientShift = keyframes`
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
`;

// ⑧ 毛玻璃淡入（面板/弹层 backdrop-filter）
export const glassFade = keyframes`
  0% { opacity: 0; backdrop-filter: blur(0); }
  100% { opacity: 1; backdrop-filter: blur(20px); }
`;

// ⑨ 纯淡入
export const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

export const animations = {
  pulse,
  progress,
  spinner,
  slideUpScale,
  slideDown,
  shimmer,
  gradientShift,
  glassFade,
  fadeIn,
};

export const GlobalStyle = createGlobalStyle`
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body, #root { height: 100%; width: 100%; }
  body {
    background:
      radial-gradient(ellipse 110vw 60vh at 10% -5%,  rgba(99,102,241,0.18), transparent 55%),
      radial-gradient(ellipse 80vw  55vh at 90% 5%,   rgba(139,92,246,0.14), transparent 50%),
      radial-gradient(ellipse 60vw  50vh at 50% 100%, rgba(6,182,212,0.10),   transparent 50%),
      #020204;
    color: ${colors.textPrimary};
    font-family: ${fonts.text};
    font-size: ${fontSize.base};
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    overflow: hidden;
  }
  button {
    font-family: inherit;
    font-size: inherit;
    color: inherit;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
  }
  input, textarea { font-family: inherit; font-size: inherit; color: inherit; background: none; border: none; outline: none; }
  a { color: inherit; text-decoration: none; }
  img { display: block; max-width: 100%; }
  ::-webkit-scrollbar { width: 8px; height: 8px; }
  ::-webkit-scrollbar-thumb { background: ${colors.surface.a15}; border-radius: 4px; }
  ::-webkit-scrollbar-thumb:hover { background: ${colors.surface.a25}; }
  ::-webkit-scrollbar-track { background: transparent; }

  // Material Symbols 图标基样式
  .material-symbols-rounded {
    font-family: ${fonts.symbols};
    font-weight: normal;
    font-style: normal;
    font-size: 20px;
    line-height: 1;
    letter-spacing: normal;
    text-transform: none;
    display: inline-block;
    white-space: nowrap;
    word-wrap: normal;
    direction: ltr;
    -webkit-font-feature-settings: 'liga';
    -webkit-font-smoothing: antialiased;
    font-feature-settings: 'liga';
    font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
  }
`;

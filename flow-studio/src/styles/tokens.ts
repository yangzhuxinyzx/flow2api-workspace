// Flow 设计 token —— 扒自 Google Flow 源码/运行时（见 flow-spec.md）
// 纯 CSS + styled-components，无 framer-motion/gsap

export const colors = {
  bg: '#000000', // 纯黑底
  textPrimary: '#ffffff',
  textSecondary: 'rgba(218, 220, 224, 0.75)',
  // ⭐ 蓝调灰阶（关键：不是纯白透明，Google dark theme 惯例）
  surface: {
    a5: 'rgba(218, 220, 224, 0.05)', // 底纹
    a10: 'rgba(218, 220, 224, 0.10)',
    a15: 'rgba(218, 220, 224, 0.15)',
    a25: 'rgba(218, 220, 224, 0.25)',
  },
  card: 'rgba(22, 23, 24, 0.5)',
  cardRaised: 'rgba(22, 23, 24, 0.9)',
  graySolid: 'rgb(48, 48, 49)',
  textLight: 'rgb(232, 234, 237)',
  highlight: 'rgba(255, 255, 255, 0.15)',
  danger: '#f28b82',
};

export const fonts = {
  text: '"Google Sans Text", "Google Sans", "Inter", system-ui, -apple-system, sans-serif',
  display: '"Google Sans", "Google Sans Text", system-ui, sans-serif',
  symbols: '"Material Symbols Rounded", "Google Symbols"',
};

export const fontSize = {
  xs: '11px',
  sm: '12px',
  base: '14px',
  md: '16px',
};

export const radius = {
  xs: '2px',
  sm: '8px',
  md: '12px',
  chip: '15px',
  btn: '16px',
  lg: '17px',
  xl: '24px',
  pill: '30px',
  capsule: '9999px',
};

export const easing = {
  emphasized: 'cubic-bezier(0.16, 1, 0.3, 1)', // Material emphasized decelerate
  standard: 'ease-in-out',
};

export const duration = {
  fast: '100ms', // 按钮/chip 状态切换
  quick: '200ms', // hover / scale
  normal: '300ms',
  slow: '400ms', // 进出场 / 面板展开
};

export const transition = {
  // 按钮/chip 状态切换（快反馈）
  state: `background-color ${duration.fast} ease-in-out, color ${duration.fast} ease-in-out, box-shadow ${duration.fast} ease-in-out, filter ${duration.fast} ease-in-out, backdrop-filter ${duration.fast} ease-in-out`,
  // nav 进出场
  navEnter: `opacity ${duration.slow} ${easing.emphasized}, transform ${duration.slow} ${easing.emphasized}, visibility ${duration.slow} ${easing.emphasized}`,
  // 左栏展开
  panel: `padding-top ${duration.slow} ease-in-out, width ${duration.slow} ease-in-out, opacity ${duration.slow} ease-in-out, padding-left ${duration.slow} ease-in-out, visibility ${duration.slow} ease-in-out`,
  // tile / 卡片 hover
  hover: `transform ${duration.quick} ease-in-out, box-shadow ${duration.quick} ease-in-out`,
};

// 间距栅格（4px 基准）
export const space = {
  xs: '4px',
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '24px',
  xxl: '32px',
};

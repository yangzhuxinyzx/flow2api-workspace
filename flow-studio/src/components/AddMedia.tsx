import { useState, useRef, useEffect } from 'react';
import styled from 'styled-components';
import { colors, fontSize, radius, transition } from '../styles/tokens';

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

const Wrap = styled.div`
  position: relative;
`;
const Trigger = styled.button`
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
const Menu = styled.div`
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  min-width: 200px;
  background: ${colors.cardRaised};
  backdrop-filter: blur(20px);
  border: 1px solid ${colors.surface.a15};
  border-radius: ${radius.md};
  padding: 6px;
  z-index: 100;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
  animation: am-in 0.15s ease-out;
  @keyframes am-in {
    from {
      opacity: 0;
      transform: translateY(-6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;
const Item = styled.button`
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  border-radius: ${radius.sm};
  color: ${colors.textPrimary};
  font-size: ${fontSize.sm};
  text-align: left;
  transition: ${transition.state};
  &:hover {
    background: ${colors.surface.a15};
  }
`;

const ITEMS = [
  { icon: 'upload', label: '上传媒体', value: 'upload' },
  { icon: 'folder', label: '创建合集', value: 'collection' },
  { icon: 'account_circle', label: '创建角色', value: 'character' },
  { icon: 'play_movies', label: '创建场景', value: 'scene' },
];

export default function AddMedia({ onAction }: { onAction?: (type: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  return (
    <Wrap ref={ref}>
      <Trigger onClick={() => setOpen((v) => !v)} title="添加媒体">
        <Icon name="add" />
      </Trigger>
      {open && (
        <Menu>
          {ITEMS.map((it) => (
            <Item
              key={it.value}
              onClick={() => {
                setOpen(false);
                onAction?.(it.value);
              }}
            >
              <Icon name={it.icon} style={{ fontSize: 18 }} />
              {it.label}
            </Item>
          ))}
        </Menu>
      )}
    </Wrap>
  );
}

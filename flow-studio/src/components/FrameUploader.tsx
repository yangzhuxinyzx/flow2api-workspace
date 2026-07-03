import styled from 'styled-components';
import { useGenStore } from '../store/generationStore';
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
  display: flex;
  gap: 12px;
`;
const Slot = styled.label<{ filled?: boolean }>`
  flex: 0 0 140px;
  aspect-ratio: 16 / 9;
  border: 1px dashed ${(p) => (p.filled ? colors.surface.a25 : colors.surface.a25)};
  border-radius: ${radius.md};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  cursor: pointer;
  color: ${colors.textSecondary};
  font-size: ${fontSize.xs};
  transition: ${transition.state};
  position: relative;
  overflow: hidden;
  background: ${colors.surface.a5};
  &:hover {
    background: ${colors.surface.a10};
    border-color: ${colors.surface.a25};
    color: ${colors.textPrimary};
  }
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .clear {
    position: absolute;
    top: 4px;
    right: 4px;
    z-index: 2;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.6);
    color: #fff;
    display: none;
    align-items: center;
    justify-content: center;
  }
  &:hover .clear {
    display: flex;
  }
`;
const SlotLabel = styled.span`
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 4px;
`;

function fileToDataURL(file: File): Promise<string> {
  return import('../lib/imageCompress').then((m) => m.fileToCompressedDataURL(file));
}

export default function FrameUploader() {
  const startImage = useGenStore((s) => s.startImage);
  const endImage = useGenStore((s) => s.endImage);
  const setStartImage = useGenStore((s) => s.setStartImage);
  const setEndImage = useGenStore((s) => s.setEndImage);

  return (
    <Wrap>
      <Slot filled={!!startImage}>
        {startImage && <img src={startImage} alt="首帧" />}
        {startImage && (
          <button
            className="clear"
            onClick={(e) => {
              e.preventDefault();
              setStartImage(null);
            }}
          >
            <Icon name="close" style={{ fontSize: 14 }} />
          </button>
        )}
        {!startImage && (
          <>
            <Icon name="image" style={{ fontSize: 22 }} />
            <SlotLabel>首帧</SlotLabel>
          </>
        )}
        <input
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) setStartImage(await fileToDataURL(f));
          }}
        />
      </Slot>

      <Slot filled={!!endImage}>
        {endImage && <img src={endImage} alt="尾帧" />}
        {endImage && (
          <button
            className="clear"
            onClick={(e) => {
              e.preventDefault();
              setEndImage(null);
            }}
          >
            <Icon name="close" style={{ fontSize: 14 }} />
          </button>
        )}
        {!endImage && (
          <>
            <Icon name="image" style={{ fontSize: 22 }} />
            <SlotLabel>尾帧</SlotLabel>
          </>
        )}
        <input
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) setEndImage(await fileToDataURL(f));
          }}
        />
      </Slot>
    </Wrap>
  );
}

import styled from 'styled-components';
import { useGenStore, MAX_REFERENCE_IMAGES } from '../store/generationStore';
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
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;
const Grid = styled.div`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
`;
const Thumb = styled.div`
  position: relative;
  width: 72px;
  height: 72px;
  border-radius: ${radius.md};
  overflow: hidden;
  border: 1px solid ${colors.surface.a15};
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .rm {
    position: absolute;
    top: 2px;
    right: 2px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.65);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 0.15s;
  }
  &:hover .rm {
    opacity: 1;
  }
`;
const AddSlot = styled.label<{ disabled?: boolean }>`
  width: 72px;
  height: 72px;
  border: 1px dashed ${colors.surface.a25};
  border-radius: ${radius.md};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  cursor: ${(p) => (p.disabled ? 'not-allowed' : 'pointer')};
  color: ${colors.textSecondary};
  background: ${colors.surface.a5};
  transition: ${transition.state};
  opacity: ${(p) => (p.disabled ? 0.4 : 1)};
  &:hover {
    background: ${colors.surface.a10};
    color: ${colors.textPrimary};
  }
  span {
    font-size: ${fontSize.xs};
  }
`;
const Hint = styled.div`
  font-size: ${fontSize.xs};
  color: ${colors.textSecondary};
  white-space: nowrap;
`;

function fileToDataURL(file: File): Promise<string> {
  // 压缩，避免 base64 超 body 限制
  return import('../lib/imageCompress').then((m) => m.fileToCompressedDataURL(file));
}

export default function ReferenceUploader() {
  const images = useGenStore((s) => s.referenceImages);
  const add = useGenStore((s) => s.addReferenceImage);
  const remove = useGenStore((s) => s.removeReferenceImage);
  const full = images.length >= MAX_REFERENCE_IMAGES;

  return (
    <Wrap>
      <Grid>
        {images.map((src, i) => (
          <Thumb key={i}>
            <img src={src} alt={`参考${i + 1}`} />
            <button className="rm" onClick={() => remove(i)}>
              <Icon name="close" style={{ fontSize: 12 }} />
            </button>
          </Thumb>
        ))}
        <AddSlot disabled={full} title={full ? `最多 ${MAX_REFERENCE_IMAGES} 张` : '添加参考图'}>
          <Icon name="add_photo_alternate" style={{ fontSize: 22 }} />
          <span>{full ? '已满' : '添加'}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            style={{ display: 'none' }}
            disabled={full}
            onChange={async (e) => {
              const files = Array.from(e.target.files || []);
              for (const f of files) {
                const d = await fileToDataURL(f);
                add(d);
              }
              e.target.value = '';
            }}
          />
        </AddSlot>
      </Grid>
      <Hint>
        {images.length}/{MAX_REFERENCE_IMAGES} · 参考(r2v)
      </Hint>
    </Wrap>
  );
}

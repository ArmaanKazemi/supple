import { useEffect, useState } from 'react';
import { getMedia } from '../db/db';

function useMediaUrl(id?: string) {
  const [m, setM] = useState<{ url: string; type: string } | null>(null);
  useEffect(() => {
    if (!id) return setM(null);
    let url = '';
    let alive = true;
    getMedia(id).then((rec) => {
      if (!rec || !alive) return;
      url = URL.createObjectURL(rec.blob);
      setM({ url, type: rec.type });
    });
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [id]);
  return m;
}

/** Your own photo or video for a move (looped, muted). */
export function MediaView({ id, className }: { id: string; className?: string }) {
  const m = useMediaUrl(id);
  if (!m) return <div className={`media ${className ?? ''}`} />;
  return m.type.startsWith('video')
    ? <video className={`media ${className ?? ''}`} src={m.url} autoPlay loop muted playsInline />
    : <img className={`media ${className ?? ''}`} src={m.url} alt="" />;
}

export function MediaThumb({ id }: { id: string }) {
  const m = useMediaUrl(id);
  if (!m) return null;
  return m.type.startsWith('video')
    ? <video className="media thumb" src={`${m.url}#t=0.5`} muted playsInline preload="metadata" />
    : <img className="media thumb" src={m.url} alt="" />;
}

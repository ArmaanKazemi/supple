import { memo, useEffect, useState } from 'react';
import type { Backdrop as BackdropId } from '../types';

/**
 * Soft, motion-blurred "photo" backdrops generated as SVG. Nothing is
 * downloaded: each mood is a few coloured shapes pushed through an
 * anisotropic blur (wide horizontally, narrow vertically) so it reads like a
 * camera panned past foliage, sea or skin. A film-grain layer sits on top.
 * Later you can attach your own photo to a routine and it gets the same treatment.
 */

interface Mood {
  base: string;
  blobs: [string, number][]; // colour, weight
  angle: number;
}

const MOODS: Record<BackdropId, Mood> = {
  moss: { base: '#2a3a1f', angle: -18, blobs: [['#5f8a33', 3], ['#a9c45a', 2], ['#cfd9e2', 2], ['#2f4a1e', 3], ['#e6e3c9', 1], ['#7f6b3c', 1]] },
  dusk: { base: '#1f1c22', angle: -8, blobs: [['#c4652b', 2], ['#6f5a55', 3], ['#a7aab0', 2], ['#2c2a33', 3], ['#e09a5c', 1]] },
  sand: { base: '#bfae8d', angle: -12, blobs: [['#e8dcc1', 3], ['#9c7d52', 2], ['#f3ecdd', 2], ['#6f6a5a', 1], ['#d1b78a', 2]] },
  sea: { base: '#2c3c45', angle: -6, blobs: [['#6f8f9c', 3], ['#c8d2d4', 2], ['#1e2a31', 2], ['#d27a3e', 1], ['#a8b7b5', 2]] },
  ember: { base: '#22130e', angle: -22, blobs: [['#a9461f', 3], ['#e08a4c', 2], ['#3b1d12', 3], ['#d8b48a', 1], ['#6a2b16', 2]] },
  fog: { base: '#5e6268', angle: -10, blobs: [['#aeb3b8', 3], ['#d7d9dc', 2], ['#7d8a6a', 1], ['#43474d', 2], ['#c9c0ad', 1]] },
};

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function svgFor(id: BackdropId, seed: number) {
  const m = MOODS[id];
  const r = rng(seed * 9973 + id.length * 131);
  const W = 400, H = 800;
  const shapes: string[] = [];
  for (const [color, weight] of m.blobs) {
    for (let i = 0; i < weight * 2; i++) {
      const cx = r() * W * 1.3 - W * 0.15;
      const cy = r() * H * 1.1 - H * 0.05;
      const rx = 60 + r() * 220;
      const ry = 30 + r() * 120;
      shapes.push(`<ellipse cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}" fill="${color}" opacity="${(0.55 + r() * 0.45).toFixed(2)}"/>`);
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="70 14"/></filter>
<filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="30"/></filter></defs>
<rect width="${W}" height="${H}" fill="${m.base}"/>
<g filter="url(#s)" opacity="0.9"><g transform="rotate(${m.angle} ${W / 2} ${H / 2})">${shapes.slice(0, 6).join('')}</g></g>
<g filter="url(#b)"><g transform="rotate(${m.angle} ${W / 2} ${H / 2})">${shapes.join('')}</g></g>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Rasterise each SVG once into a small bitmap. Safari re-renders filtered SVG
// backgrounds on every repaint, which is what made scrolling and the session
// screen stutter. A 240 × 480 bitmap scaled up looks identical (it's blurry anyway).
const cache = new Map<string, Promise<string>>();
function backdropUrl(id: BackdropId, seed: number): Promise<string> {
  const key = `${id}:${seed}`;
  let v = cache.get(key);
  if (!v) {
    const svg = svgFor(id, seed);
    v = new Promise<string>((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = 240;
          c.height = 480;
          c.getContext('2d')!.drawImage(img, 0, 0, 240, 480);
          c.toBlob((b) => resolve(b ? `url(${URL.createObjectURL(b)})` : `url("${img.src}")`), 'image/jpeg', 0.9);
        } catch {
          resolve(`url("${img.src}")`);
        }
      };
      img.onerror = () => resolve('none');
      img.src = svg;
    });
    cache.set(key, v);
  }
  return v;
}

const GRAIN = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.9 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>',
)}")`;

interface Props {
  mood: BackdropId;
  seed?: number;
  photoUrl?: string;
  /** Darken toward the bottom so text stays legible. */
  shade?: 'none' | 'bottom' | 'full';
}

export const Backdrop = memo(function Backdrop({ mood, seed = 1, photoUrl, shade = 'bottom' }: Props) {
  const [bg, setBg] = useState<string>();
  useEffect(() => {
    if (photoUrl) return setBg(`url(${photoUrl})`);
    let alive = true;
    backdropUrl(mood, seed).then((u) => alive && setBg(u));
    return () => { alive = false; };
  }, [mood, seed, photoUrl]);
  return (
    <div className="bd" aria-hidden style={{ backgroundColor: MOODS[mood].base }}>
      <div className={`bd-img${photoUrl ? ' bd-photo' : ''}${bg ? ' ready' : ''}`} style={bg ? { backgroundImage: bg } : undefined} />
      <div className="bd-grain" style={{ backgroundImage: GRAIN }} />
      {shade !== 'none' && <div className={`bd-shade bd-shade-${shade}`} />}
    </div>
  );
});

/** A dark tone of a mood, matching the bottom of a fully shaded backdrop. */
export function moodRoot(mood: BackdropId) {
  const hex = MOODS[mood].base.slice(1);
  const c = [0, 2, 4].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.42));
  return `rgb(${c.join(',')})`;
}

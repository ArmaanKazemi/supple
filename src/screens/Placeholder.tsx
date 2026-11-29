import { Backdrop } from '../ui/Backdrop';
import type { Backdrop as B } from '../types';

export function Placeholder({ title, phase, mood }: { title: string; phase: number; mood: B }) {
  return (
    <div className="screen">
      <header className="top"><div><div className="label">Coming in phase {phase}</div><h1 className="title">{title}</h1></div></header>
      <section className="hero card-photo short">
        <Backdrop mood={mood} seed={4} drift />
        <div className="hero-copy"><p className="display sm">{title}</p><p className="muted">This screen is built in phase {phase}.</p></div>
      </section>
    </div>
  );
}

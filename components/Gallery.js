'use client';
import { useState, useEffect, useCallback } from 'react';

export default function Gallery({ items, cats = [], filters = false }) {
  const [cat, setCat] = useState('all');
  const [open, setOpen] = useState(null);
  const shown = cat === 'all' ? items : items.filter((i) => i.category_id === cat);
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d) => setOpen((o) => (o === null ? o : (o + d + shown.length) % shown.length)), [shown.length]);

  useEffect(() => {
    if (open === null) return;
    const k = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, close, step]);

  const cur = open === null ? null : shown[open];
  const dl = (it) => `${it.src}?download=${encodeURIComponent(`${it.title || 'download'}.${it.path.split('.').pop()}`)}`;

  return (
    <>
      {filters && cats.length > 0 && (
        <div className="chips">
          <button className={cat === 'all' ? 'on' : ''} onClick={() => setCat('all')}>All</button>
          {cats.map((c) => (
            <button key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => setCat(c.id)}>{c.name}</button>
          ))}
        </div>
      )}
      {shown.length === 0 ? (
        <p className="empty">Nothing here yet.</p>
      ) : (
        <div className="grid">
          {shown.map((it, i) => (
            <button key={it.id} className="tile" onClick={() => setOpen(i)} aria-label={it.title || 'Open'}>
              <img src={it.thumb || it.src} alt={it.title || ''} loading="lazy" />
              {it.kind === 'video' && <span className="play">▶</span>}
            </button>
          ))}
        </div>
      )}
      {cur && (
        <div className="lb" onClick={close} role="dialog" aria-modal="true">
          <div className="lbin" onClick={(e) => e.stopPropagation()}>
            {cur.kind === 'video' ? (
              <video key={cur.id} src={cur.src} poster={cur.thumb || undefined} controls autoPlay playsInline />
            ) : (
              <img src={cur.src} alt={cur.title || ''} />
            )}
            <div className="lbbar">
              <div>
                <strong>{cur.title}</strong>
                {cur.description && <p>{cur.description}</p>}
              </div>
              <a className="btn" href={dl(cur)}>Download</a>
            </div>
          </div>
          <button className="x" onClick={close} aria-label="Close">✕</button>
          {shown.length > 1 && (
            <>
              <button className="nv l" aria-label="Previous" onClick={(e) => { e.stopPropagation(); step(-1); }}>‹</button>
              <button className="nv r" aria-label="Next" onClick={(e) => { e.stopPropagation(); step(1); }}>›</button>
            </>
          )}
        </div>
      )}
    </>
  );
}

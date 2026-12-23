'use client';
import { useState, useEffect, useCallback } from 'react';
import '../app/cats.css';

function Thumb({ it }) {
  const src = it.thumb || (it.kind === 'photo' ? it.src : null);
  return src ? <img src={src} alt={it.title || ''} loading="lazy" /> : <video src={it.src} preload="metadata" muted playsInline />;
}

export default function Gallery({ items, cats = [], filters = false }) {
  const [cat, setCat] = useState(null);
  const [open, setOpen] = useState(null);
  const groups = filters
    ? [...cats, { id: 'none', name: 'Other' }]
        .map((c) => ({ ...c, list: items.filter((i) => (c.id === 'none' ? !i.category_id : i.category_id === c.id)) }))
        .filter((g) => g.list.length)
    : [];
  const current = filters ? groups.find((g) => g.id === cat) : null;
  const shown = filters ? (current ? current.list : []) : items;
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
      {filters && !current && (
        groups.length === 0 ? (
          <p className="empty">Nothing here yet.</p>
        ) : (
          <div className="cats">
            {groups.map((g) => (
              <button key={g.id} className="catcard" onClick={() => setCat(g.id)}>
                <Thumb it={g.list[0]} />
                <span className="catname">{g.name}<small>{g.list.length}</small></span>
              </button>
            ))}
          </div>
        )
      )}
      {filters && current && (
        <div className="backbar">
          <button className="back" onClick={() => { setCat(null); setOpen(null); }}>‹ Categories</button>
          <h2 className="h2">{current.name}</h2>
        </div>
      )}
      {(!filters || current) && (
        shown.length === 0 ? (
          <p className="empty">Nothing here yet.</p>
        ) : (
          <div className="grid">
            {shown.map((it, i) => (
              <button key={it.id} className="tile" onClick={() => setOpen(i)} aria-label={it.title || 'Open'}>
                <Thumb it={it} />
                {it.kind === 'video' && <span className="play">▶</span>}
              </button>
            ))}
          </div>
        )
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

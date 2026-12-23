import Link from 'next/link';
import Gallery from '../components/Gallery';
import { getMedia, getSettings } from '../lib/data';
import { mediaUrl } from '../lib/supabase';
export const revalidate = 10;

export default async function Home() {
  const [s, feat] = await Promise.all([getSettings(), getMedia(null, true)]);
  const name = s.site_name || 'Sameer';
  const contacts = [
    ['Email', s.email && `mailto:${s.email}`], ['Phone', s.phone && `tel:${s.phone}`],
    ['Instagram', s.instagram], ['X', s.x], ['Facebook', s.facebook], ['YouTube', s.youtube],
  ].filter((c) => c[1]);
  return (
    <main>
      <section className="hero">
        <p className="eyebrow">{s.eyebrow || 'A personal collection of moments'}</p>
        <h1>{s.headline || 'Moments worth keeping'}</h1>
        <p className="sub">{s.tagline || 'Photographs and films, thoughtfully gathered in one place.'}</p>
        <div className="cta">
          <Link className="btn" href="/photos">Browse photos</Link>
          <Link className="btn ghost" href="/videos">Watch videos</Link>
        </div>
      </section>
      {feat.length > 0 && (
        <section className="wrap"><h2 className="h2">Featured</h2><Gallery items={feat} /></section>
      )}
      {(s.about || s.avatar_path) && (
        <section id="about" className="wrap about">
          {s.avatar_path && <img className="avatar" src={mediaUrl(s.avatar_path)} alt={name} />}
          <div><h2 className="h2">About</h2><p>{s.about}</p></div>
        </section>
      )}
      {contacts.length > 0 && (
        <section id="contact" className="wrap">
          <h2 className="h2">Contact</h2>
          <div className="chips">
            {contacts.map(([l, h]) => (
              <a key={l} className="btn ghost" href={h} target="_blank" rel="noopener noreferrer">{l}</a>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

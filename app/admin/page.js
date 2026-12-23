'use client';
import { useEffect, useState, useCallback } from 'react';
import { supabase, mediaUrl } from '../../lib/supabase';

const ADMIN = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').toLowerCase();
const MAX_VIDEO = 50 * 1024 * 1024;
const uid = () => crypto.randomUUID();
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not read this image')); i.src = src; });
function toBlob(src, w, h, max, q = 0.85) {
  const r = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * r); c.height = Math.round(h * r);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, 'image/jpeg', q));
}
async function videoPoster(file) {
  const u = URL.createObjectURL(file);
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u;
  await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = rej; });
  v.currentTime = Math.min(1, (v.duration || 2) / 2);
  await new Promise((res) => { v.onseeked = res; });
  const b = await toBlob(v, v.videoWidth, v.videoHeight, 800, 0.8);
  URL.revokeObjectURL(u);
  return b;
}
async function put(path, blob, type) {
  const { error } = await supabase.storage.from('media').upload(path, blob, { contentType: type, cacheControl: '31536000' });
  if (error) throw error;
}
const removeFiles = (paths) => supabase.storage.from('media').remove(paths.filter(Boolean));

async function prepare(kind, file) {
  const id = uid();
  if (kind === 'photo') {
    if (!file.type.startsWith('image/')) throw new Error('Not an image');
    const u = URL.createObjectURL(file);
    const img = await loadImg(u);
    const full = await toBlob(img, img.naturalWidth, img.naturalHeight, 2200);
    const th = await toBlob(img, img.naturalWidth, img.naturalHeight, 640, 0.8);
    URL.revokeObjectURL(u);
    await put(`photos/${id}.jpg`, full, 'image/jpeg');
    await put(`photos/${id}_t.jpg`, th, 'image/jpeg');
    return { path: `photos/${id}.jpg`, thumb_path: `photos/${id}_t.jpg` };
  }
  if (!file.type.startsWith('video/')) throw new Error('Not a video');
  if (file.size > MAX_VIDEO) throw new Error('Over the 50 MB limit');
  const ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `videos/${id}.${ext}`;
  await put(path, file, file.type);
  let thumb_path = null;
  try { const p = await videoPoster(file); if (p) { thumb_path = `videos/${id}_t.jpg`; await put(thumb_path, p, 'image/jpeg'); } } catch {}
  return { path, thumb_path };
}

export default function Admin() {
  const [user, setUser] = useState(undefined);
  const [tab, setTab] = useState('photo');
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user || null));
    const { data: l } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user || null));
    return () => l.subscription.unsubscribe();
  }, []);
  if (user === undefined) return <main className="wrap"><p className="hint">Loading…</p></main>;
  if (!user) return <Login />;
  if ((user.email || '').toLowerCase() !== ADMIN)
    return (
      <main className="wrap narrow">
        <h1 className="h1">Access denied</h1>
        <p className="hint">{user.email} is not the admin account.</p>
        <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </main>
    );
  return (
    <main className="wrap">
      <div className="row"><h1 className="h1">Dashboard</h1><button className="btn ghost sm" onClick={() => supabase.auth.signOut()}>Sign out</button></div>
      <div className="chips">
        {[['photo', 'Photos'], ['video', 'Videos'], ['cats', 'Categories'], ['site', 'Site info']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {tab === 'photo' && <Media kind="photo" />}
      {tab === 'video' && <Media kind="video" />}
      {tab === 'cats' && <><Cats kind="photo" /><Cats kind="video" /></>}
      {tab === 'site' && <Site />}
    </main>
  );
}

function Login() {
  const [e, setE] = useState(''); const [p, setP] = useState(''); const [msg, setMsg] = useState('');
  const go = async (ev) => { ev.preventDefault(); const { error } = await supabase.auth.signInWithPassword({ email: e, password: p }); if (error) setMsg(error.message); };
  const g = () => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/admin` } });
  return (
    <main className="wrap narrow">
      <h1 className="h1">Admin sign in</h1>
      <form onSubmit={go} className="form">
        <input type="email" placeholder="Email" value={e} onChange={(x) => setE(x.target.value)} required autoComplete="email" />
        <input type="password" placeholder="Password" value={p} onChange={(x) => setP(x.target.value)} required autoComplete="current-password" />
        <button className="btn">Sign in</button>
      </form>
      <button className="btn ghost" onClick={g}>Sign in with Google</button>
      {msg && <p className="err">{msg}</p>}
    </main>
  );
}

function Media({ kind }) {
  const [cats, setCats] = useState([]); const [items, setItems] = useState([]);
  const [cat, setCat] = useState(''); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const load = useCallback(async () => {
    const [c, m] = await Promise.all([
      supabase.from('categories').select('*').eq('kind', kind).order('sort').order('name'),
      supabase.from('media').select('*').eq('kind', kind).order('created_at', { ascending: false }),
    ]);
    setCats(c.data || []); setItems(m.data || []);
  }, [kind]);
  useEffect(() => { load(); }, [load]);

  const upload = async (files) => {
    setBusy(true); const errs = [];
    for (const f of files) {
      try {
        setMsg(`Uploading ${f.name}…`);
        const r = await prepare(kind, f);
        const { error } = await supabase.from('media').insert({ kind, category_id: cat || null, title: f.name.replace(/\.[^.]+$/, ''), ...r });
        if (error) throw error;
      } catch (x) { errs.push(`${f.name}: ${x.message}`); }
    }
    setBusy(false); setMsg(errs.length ? errs.join('\n') : 'Upload complete.'); load();
  };
  const save = async (it, patch) => {
    const { error } = await supabase.from('media').update(patch).eq('id', it.id);
    setMsg(error ? error.message : 'Saved.'); load();
  };
  const replace = async (it, f) => {
    setBusy(true);
    try {
      setMsg('Replacing…');
      const r = await prepare(kind, f);
      const { error } = await supabase.from('media').update(r).eq('id', it.id);
      if (error) throw error;
      await removeFiles([it.path, it.thumb_path]);
      setMsg('Replaced.'); load();
    } catch (x) { setMsg(x.message); }
    setBusy(false);
  };
  const del = async (it) => {
    if (!confirm('Delete this permanently?')) return;
    const { error } = await supabase.from('media').delete().eq('id', it.id);
    if (error) return setMsg(error.message);
    await removeFiles([it.path, it.thumb_path]);
    setMsg('Deleted.'); load();
  };
  const accept = kind === 'photo' ? 'image/*' : 'video/*';
  const CatSelect = (props) => (
    <select {...props}><option value="">No category</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
  );
  return (
    <section className="panel">
      <h2 className="h2">Upload {kind === 'photo' ? 'photos' : 'videos'}</h2>
      <div className="form">
        <CatSelect value={cat} onChange={(e) => setCat(e.target.value)} />
        <input type="file" accept={accept} multiple={kind === 'photo'} disabled={busy}
          onChange={(e) => { const f = [...e.target.files]; e.target.value = ''; if (f.length) upload(f); }} />
      </div>
      {kind === 'video' && <p className="hint">Each video must be under 50 MB.</p>}
      {msg && <p className="hint pre">{msg}</p>}
      <div className="list">
        {items.map((it) => (
          <div className="item" key={it.id}>
            {it.thumb_path || kind === 'photo'
              ? <img src={mediaUrl(it.thumb_path || it.path)} alt="" />
              : <video src={mediaUrl(it.path)} preload="metadata" muted />}
            <div className="f">
              <input defaultValue={it.title || ''} placeholder="Title" maxLength={120}
                onBlur={(e) => e.target.value !== (it.title || '') && save(it, { title: e.target.value })} />
              <textarea defaultValue={it.description || ''} placeholder="Description" rows={2} maxLength={500}
                onBlur={(e) => e.target.value !== (it.description || '') && save(it, { description: e.target.value })} />
              <CatSelect value={it.category_id || ''} onChange={(e) => save(it, { category_id: e.target.value || null })} />
              <div className="row">
                <label className="chk"><input type="checkbox" checked={it.featured} onChange={(e) => save(it, { featured: e.target.checked })} /> Featured</label>
                <label className="btn ghost sm">Replace file
                  <input type="file" hidden accept={accept} disabled={busy}
                    onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) replace(it, f); }} />
                </label>
                <button className="btn danger sm" onClick={() => del(it)}>Delete</button>
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="empty">No {kind === 'photo' ? 'photos' : 'videos'} yet. Upload your first one above.</p>}
      </div>
    </section>
  );
}

function Cats({ kind }) {
  const [list, setList] = useState([]); const [name, setName] = useState(''); const [msg, setMsg] = useState('');
  const load = useCallback(async () => {
    const { data } = await supabase.from('categories').select('*').eq('kind', kind).order('sort').order('name');
    setList(data || []);
  }, [kind]);
  useEffect(() => { load(); }, [load]);
  const add = async (e) => {
    e.preventDefault(); if (!name.trim()) return;
    const { error } = await supabase.from('categories').insert({ kind, name: name.trim().slice(0, 60), sort: list.length });
    setMsg(error ? error.message : ''); setName(''); load();
  };
  const rename = async (c, v) => {
    if (!v.trim() || v === c.name) return;
    const { error } = await supabase.from('categories').update({ name: v.trim().slice(0, 60) }).eq('id', c.id);
    setMsg(error ? error.message : ''); load();
  };
  const del = async (c) => {
    if (!confirm(`Delete "${c.name}"? Its items stay but become uncategorised.`)) return;
    const { error } = await supabase.from('categories').delete().eq('id', c.id);
    setMsg(error ? error.message : ''); load();
  };
  return (
    <section className="panel">
      <h2 className="h2">{kind === 'photo' ? 'Photo' : 'Video'} categories</h2>
      {list.map((c) => (
        <div className="row" key={c.id}>
          <input defaultValue={c.name} maxLength={60} onBlur={(e) => rename(c, e.target.value)} />
          <button className="btn danger sm" onClick={() => del(c)}>Delete</button>
        </div>
      ))}
      <form className="row" onSubmit={add}>
        <input placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        <button className="btn sm">Add category</button>
      </form>
      {msg && <p className="err">{msg}</p>}
    </section>
  );
}

const FIELDS = [['eyebrow', 'Small line above the headline'], ['headline', 'Main headline'], ['tagline', 'Subtitle under the headline'], ['site_name', 'Your name (top left)'], ['about', 'About you', true], ['email', 'Email'], ['phone', 'Phone'], ['instagram', 'Instagram link'], ['x', 'X link'], ['facebook', 'Facebook link'], ['youtube', 'YouTube link']];
function Site() {
  const [v, setV] = useState({}); const [msg, setMsg] = useState('');
  useEffect(() => { supabase.from('settings').select('*').then(({ data }) => setV(Object.fromEntries((data || []).map((r) => [r.key, r.value])))); }, []);
  const save = async (e) => {
    e.preventDefault();
    for (const k of ['instagram', 'x', 'facebook', 'youtube']) if (v[k] && !/^https:\/\//.test(v[k])) return setMsg('Links must start with https://');
    const rows = [...FIELDS.map((f) => f[0]), 'avatar_path'].map((key) => ({ key, value: v[key] || '' }));
    const { error } = await supabase.from('settings').upsert(rows);
    setMsg(error ? error.message : 'Saved.');
  };
  const avatar = async (f) => {
    try {
      const u = URL.createObjectURL(f); const img = await loadImg(u);
      const b = await toBlob(img, img.naturalWidth, img.naturalHeight, 700); URL.revokeObjectURL(u);
      const p = `site/avatar-${uid()}.jpg`; await put(p, b, 'image/jpeg');
      const { error } = await supabase.from('settings').upsert({ key: 'avatar_path', value: p });
      if (error) throw error;
      if (v.avatar_path) await removeFiles([v.avatar_path]);
      setV({ ...v, avatar_path: p }); setMsg('Profile picture updated.');
    } catch (x) { setMsg(x.message); }
  };
  return (
    <section className="panel">
      <h2 className="h2">Site info</h2>
      <p className="hint">Leave a box empty to use the default text.</p>
      <form className="form" onSubmit={save}>
        {v.avatar_path && <img className="avatar" src={mediaUrl(v.avatar_path)} alt="" />}
        <label className="hint">Profile picture <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) avatar(f); }} /></label>
        {FIELDS.map(([k, label, area]) => area
          ? <textarea key={k} rows={5} placeholder={label} value={v[k] || ''} maxLength={2000} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
          : <input key={k} placeholder={label} value={v[k] || ''} maxLength={200} onChange={(e) => setV({ ...v, [k]: e.target.value })} />)}
        <button className="btn">Save changes</button>
      </form>
      {msg && <p className="hint">{msg}</p>}
    </section>
  );
}

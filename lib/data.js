import { supabase, mediaUrl } from './supabase';
export async function getSettings() {
  const { data } = await supabase.from('settings').select('key,value');
  return Object.fromEntries((data || []).map((r) => [r.key, r.value]));
}
export async function getCategories(kind) {
  const { data } = await supabase.from('categories').select('*').eq('kind', kind).order('sort').order('name');
  return data || [];
}
export async function getMedia(kind, featured) {
  let q = supabase.from('media').select('*').order('created_at', { ascending: false });
  if (kind) q = q.eq('kind', kind);
  if (featured) q = q.eq('featured', true);
  const { data } = await q;
  return (data || []).map((m) => ({ ...m, src: mediaUrl(m.path), thumb: mediaUrl(m.thumb_path) }));
}

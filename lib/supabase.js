import { createClient } from '@supabase/supabase-js';
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabase = createClient(URL_, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const mediaUrl = (p) => (p ? `${URL_}/storage/v1/object/public/media/${p}` : null);

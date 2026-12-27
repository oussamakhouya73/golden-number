import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);

const MESSAGES = {
  bad_name: 'اكتب اسماً من حرفين إلى 30 حرفاً.',
  name_reserved: 'هذا الاسم محجوز، اختر اسماً آخر.',
  too_many: 'محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.',
  anonymous_provider_disabled: 'التسجيل بالاسم غير مفعل بعد.'
};

export const message = (code) => MESSAGES[code] || 'تعذر الاتصال. تحقق من الإنترنت وأعد المحاولة.';

export const imageUrl = (path) => supabase.storage.from('post-images').getPublicUrl(path).data.publicUrl;

// The name lives in the database; the browser only keeps the Supabase session.
export async function currentName() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  const res = await supabase.rpc('my_dashboard');
  if (res.error) throw res.error;
  return res.data.ok ? res.data.name : null;
}

export async function saveName(name) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) return { ok: false, error: error.code };
  }
  const res = await supabase.rpc('set_name', { p_name: name });
  return res.error ? { ok: false, error: res.error.code } : res.data;
}

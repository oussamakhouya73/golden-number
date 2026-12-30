import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(url, key);
// The administrator signs in on a separate session, so it never replaces the visitor account on the same browser.
export const adminClient = createClient(url, key, { auth: { storageKey: 'gn-admin' } });

const MESSAGES = {
  bad_name: 'اكتب اسماً من حرفين إلى 30 حرفاً.',
  name_reserved: 'هذا الاسم محجوز، اختر اسماً آخر.',
  too_many: 'محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.',
  anonymous_provider_disabled: 'التسجيل بالاسم غير مفعل بعد.',
  no_name: 'اكتب اسمك أولاً.',
  banned: 'هذا الحساب موقوف.',
  contest_closed: 'المسابقة غير مفتوحة حالياً.',
  no_such_code: 'هذا الكود غير موجود.',
  bad_phone: 'رقم الهاتف غير صحيح. مثال: 0612345678',
  no_chance: 'لا توجد فرصة متاحة.',
  already_entered: 'أنت مشارك في هذا السحب من قبل.',
  phone_used: 'هذا الرقم مسجل لمشارك آخر.',
  phone_mismatch: 'استعمل نفس الرقم الذي شاركت به أول مرة.',
  bad_comment: 'اكتب تعليقاً لا يتجاوز 500 حرف.',
  not_found: 'العنصر المطلوب لم يعد موجوداً.',
  close_first: 'أغلق المسابقة قبل السحب.',
  already_drawn: 'تم السحب في هذه المسابقة.',
  no_entries: 'لا يوجد مشاركون مؤهلون.',
  draw_running: 'يوجد سحب مباشر الآن. انتظر حتى ينتهي.',
  reason_required: 'اكتب سبباً من خمسة أحرف على الأقل.',
  invalid_credentials: 'كلمة السر غير صحيحة.'
};

export const message = (code) => MESSAGES[code] || 'تعذر إتمام العملية. تحقق من الإنترنت وأعد المحاولة.';

export const imageUrl = (path) => supabase.storage.from('post-images').getPublicUrl(path).data.publicUrl;

export const formatDate = (value) =>
  new Intl.DateTimeFormat('ar-MA', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

// Calls a database function; every failure comes back as { ok: false, error }.
export async function rpc(name, args, client = supabase) {
  const res = await client.rpc(name, args);
  return res.error ? { ok: false, error: res.error.code } : res.data;
}

// Everything about the visitor lives in the database; the browser only keeps the Supabase session.
export async function dashboard() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  const res = await rpc('my_dashboard');
  if (res.ok) return res;
  if (res.error === 'no_name') return null;
  throw new Error(res.error);
}

export async function ensureSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return null;
  const { error } = await supabase.auth.signInAnonymously();
  return error ? error.code : null;
}

export async function saveName(name) {
  const failed = await ensureSession();
  return failed ? { ok: false, error: failed } : rpc('set_name', { p_name: name });
}

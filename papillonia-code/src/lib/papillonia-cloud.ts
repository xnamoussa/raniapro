import { supabase } from '@/integrations/supabase/client';
import { z } from 'zod';
import { adminAccess, recoveryAccess } from './storefront-rules';
import type { AuthChangeEvent } from '@supabase/supabase-js';

let recoveryCallback = typeof window !== 'undefined' &&
  new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery';
supabase.auth.onAuthStateChange(event => {
  if (event === 'PASSWORD_RECOVERY') recoveryCallback = true;
  if (event === 'SIGNED_OUT') recoveryCallback = false;
});

const image = z.string().max(2500000).refine(v => v === '' || /^https?:\/\//.test(v) || /^data:image\/(jpeg|png|webp);base64,/.test(v));
const colorSchema = z.object({ name: z.string().trim().min(1).max(100), hex: z.string().regex(/^#[0-9a-f]{6}$/i), stock: z.number().int().min(0).max(100000), image: image.optional() });
const productSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9-]+$/).max(100), name: z.string().trim().min(2).max(200),
  description: z.string().trim().min(1).max(2000), price: z.number().positive().max(100000),
  category: z.enum(['parures', 'charms']), subcategory: z.string().max(100).optional(),
  badge: z.string().max(100).optional(), featured: z.boolean(), image, fallback: image.optional(),
  colors: z.array(colorSchema).min(1).max(30), details: z.array(z.string().max(500)).max(20).optional(), createdAt: z.number().optional(),
});
const customerSchema = z.object({
  name: z.string().trim().min(2).max(100), email: z.union([z.literal(''), z.string().email().max(254)]),
  phone: z.string().refine(v => /^(216)?\d{8}$/.test(v.replace(/\D/g, '')), 'Numéro tunisien invalide'),
  city: z.string().min(2).max(100), address: z.string().trim().min(5).max(500),
});
const cartSchema = z.array(z.object({ id: z.string().min(1).max(100), color: z.string().min(1).max(100), quantity: z.number().int().min(1).max(99) })).min(1).max(50);

export async function verifiedAdmin() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const { data, error: roleError } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' });
  return !roleError && adminAccess(user.id, data) ? user : null;
}
async function requireAdmin() {
  const user = await verifiedAdmin();
  if (!user) throw new Error('Accès réservé aux administrateurs');
  return user;
}
export async function loginAdmin(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error('Adresse e-mail ou mot de passe incorrect');
  const user = await verifiedAdmin();
  if (!user) { await supabase.auth.signOut(); throw new Error('Ce compte ne dispose pas des droits administrateur'); }
  return user;
}
export async function logoutAdmin() { await supabase.auth.signOut(); }
export function onSessionChange(callback: (event: AuthChangeEvent) => void) {
  return supabase.auth.onAuthStateChange(event => { setTimeout(() => callback(event), 0); }).data.subscription;
}
export async function requestPasswordReset(email: string) {
  const address = z.string().trim().email().max(254).parse(email);
  const { error } = await supabase.auth.resetPasswordForEmail(address, {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw new Error(error.status === 429
    ? 'Trop de demandes. Patientez quelques minutes avant de réessayer.'
    : 'L’envoi est momentanément indisponible. Réessayez plus tard.');
}
export async function recoveryReady() {
  const { data: { user }, error } = await supabase.auth.getUser();
  return !error && recoveryAccess(user?.id, recoveryCallback);
}
export async function resetPassword(password: string) {
  if (!await recoveryReady()) throw new Error('Lien invalide ou expiré. Demandez un nouveau lien.');
  const value = z.string().min(8).max(128).parse(password);
  const { error } = await supabase.auth.updateUser({ password: value });
  if (error) throw new Error('Ce mot de passe est refusé. Choisissez un mot de passe plus long avec des lettres, chiffres et symboles.');
  await supabase.auth.signOut();
}
export async function loadProducts() {
  const { data, error } = await supabase.from('products').select('storefront_data').not('storefront_key', 'is', null).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(row => productSchema.parse(row.storefront_data));
}
export async function saveProduct(value: unknown) {
  await requireAdmin();
  const p = productSchema.parse(value);
  const { error } = await supabase.from('products').upsert({ storefront_key: p.id, storefront_data: p, name: p.name, description: p.description, price: p.price, image_url: p.image, stock_quantity: p.colors.reduce((sum, c) => sum + c.stock, 0) }, { onConflict: 'storefront_key' });
  if (error) throw error;
}
export async function deleteProduct(id: string) {
  await requireAdmin();
  const { error } = await supabase.from('products').delete().eq('storefront_key', id);
  if (error) throw error;
}
export async function loadAdminOrders() {
  await requireAdmin();
  const { data, error } = await supabase.from('orders').select('storefront_data').not('storefront_data', 'is', null).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(row => row.storefront_data);
}
export async function placeOrder(customer: unknown, items: unknown) {
  const { data, error } = await supabase.rpc('papillonia_checkout', { customer: customerSchema.parse(customer), cart_items: cartSchema.parse(items) });
  if (error) throw error;
  return data;
}
export async function trackOrder(ref: string, token: string) {
  const { data, error } = await supabase.rpc('papillonia_track_order', { order_ref: ref, receipt_token: z.string().uuid().parse(token) });
  if (error) throw error;
  return data;
}
export async function updateStatus(ref: string, status: string) {
  await requireAdmin();
  const { error } = await supabase.rpc('papillonia_update_status', { order_ref: ref, new_status: status });
  if (error) throw error;
}
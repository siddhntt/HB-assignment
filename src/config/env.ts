const rawAllowedDomain =
  process.env.EXPO_PUBLIC_ALLOWED_DOMAIN?.trim().toLowerCase() || 'hbplus.fit';

const rawSupabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || '';
const rawSupabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() || '';

const rawAdminEmails = process.env.EXPO_PUBLIC_ADMIN_EMAILS?.trim() || 'admin@hbplus.fit';

const isPlaceholderUrl =
  !rawSupabaseUrl ||
  rawSupabaseUrl.includes('your-project-ref.supabase.co') ||
  !rawSupabaseUrl.startsWith('http');

const isPlaceholderKey =
  !rawSupabaseAnonKey || rawSupabaseAnonKey === 'your-supabase-anon-key';

function normalizeSupabaseUrl(url: string): string {
  if (!url || !url.startsWith('http')) {
    return url;
  }
  try {
    return new URL(url).origin;
  } catch {
    return url.replace(/\/+$/, '');
  }
}

const normalizedSupabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);

export const env = {
  allowedDomain: rawAllowedDomain.replace(/^@/, ''),
  supabaseUrl: normalizedSupabaseUrl,
  supabaseAnonKey: rawSupabaseAnonKey,
  isSupabaseConfigured: !isPlaceholderUrl && !isPlaceholderKey,
  adminEmails: rawAdminEmails
    .split(',')
    .map((email: string) => email.trim().toLowerCase())
    .filter(Boolean),
  enableDemoAuth: process.env.EXPO_PUBLIC_ENABLE_DEMO_AUTH === 'true',
} as const;

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

let browserClient: SupabaseClient | null = null;

function readPublicEnv(): { url: string; publishableKey: string } {
  const url =
    (typeof import.meta !== 'undefined' ? import.meta.env?.NEXT_PUBLIC_SUPABASE_URL : undefined) ||
    (typeof process !== 'undefined' ? process.env?.NEXT_PUBLIC_SUPABASE_URL : undefined) ||
    '';

  const publishableKey =
    (typeof import.meta !== 'undefined'
      ? import.meta.env?.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      : undefined) ||
    (typeof process !== 'undefined'
      ? process.env?.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      : undefined) ||
    '';

  return { url: url.trim(), publishableKey: publishableKey.trim() };
}

export function isSupabaseConfigured(): boolean {
  const { url, publishableKey } = readPublicEnv();
  if (!url || !publishableKey) return false;
  if (url.includes('seu-projeto.supabase.co') || publishableKey.includes('sua_chave')) {
    return false;
  }
  return /^https?:\/\/.+/.test(url);
}

export function getSupabaseBrowserClient(): SupabaseClient {
  if (browserClient) return browserClient;

  const { url, publishableKey } = readPublicEnv();
  if (!url || !publishableKey) {
    throw new Error(
      'Variáveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY não configuradas no .env.local.'
    );
  }

  browserClient = createBrowserClient(url, publishableKey);
  return browserClient;
}

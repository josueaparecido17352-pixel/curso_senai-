import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let adminClient: SupabaseClient | null = null;

/**
 * Cliente administrativo (Service Role) usando SUPABASE_SECRET_KEY.
 * Uso exclusivo no servidor (Server Actions / scripts/seed.ts).
 */
export function getSupabaseAdminClient(): SupabaseClient {
  if (typeof window !== 'undefined') {
    throw new Error(
      'Erro de segurança: admin.ts (SUPABASE_SECRET_KEY) não pode ser executado no navegador.'
    );
  }

  if (adminClient) return adminClient;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !secretKey) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY precisam estar preenchidas no .env.local.'
    );
  }

  if (
    supabaseUrl.includes('seu-projeto.supabase.co') ||
    secretKey.includes('sua_chave_secreta')
  ) {
    throw new Error(
      'Substitua os valores de exemplo no .env.local pelas chaves reais do Supabase.'
    );
  }

  adminClient = createClient(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return adminClient;
}

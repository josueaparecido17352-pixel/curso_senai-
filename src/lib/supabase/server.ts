import { createServerClient, type CookieMethodsServer } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface ServerClientOptions {
  cookies: CookieMethodsServer;
}

/**
 * Cria um Supabase Server Client usando @supabase/ssr para Server Components,
 * Server Actions, Route Handlers ou middlewares SSR.
 */
export function createSupabaseServerClient({ cookies }: ServerClientOptions): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY são obrigatórias no servidor.'
    );
  }

  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies,
  });
}

export interface JwkKey {
  kid?: string;
  kty: string;
  alg?: string;
  use?: string;
  crv?: string;
  x?: string;
  y?: string;
  n?: string;
  e?: string;
}

/**
 * Busca o conjunto de chaves públicas (JWKS) em SUPABASE_JWKS_URL
 * para validação de tokens JWT no backend/middleware.
 */
export async function fetchSupabaseJwks(): Promise<{ keys: JwkKey[] }> {
  const jwksUrl =
    process.env.SUPABASE_JWKS_URL ||
    (process.env.NEXT_PUBLIC_SUPABASE_URL
      ? `${process.env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, '')}/auth/v1/.well-known/jwks.json`
      : '');

  if (!jwksUrl) {
    throw new Error('SUPABASE_JWKS_URL não configurada.');
  }

  const response = await fetch(jwksUrl, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Falha ao consultar JWKS (${response.status}): ${response.statusText}`);
  }

  return (await response.json()) as { keys: JwkKey[] };
}

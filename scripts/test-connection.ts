import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';

function loadEnvLocalFallback(): void {
  const envPath = resolve(process.cwd(), '.env.local');
  if (!existsSync(envPath)) return;

  const content = readFileSync(envPath, 'utf-8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function isPlaceholder(val?: string): boolean {
  if (!val) return true;
  return (
    val.includes('seu-projeto.supabase.co') ||
    val.includes('sua_chave') ||
    val.trim() === ''
  );
}

async function main(): Promise<void> {
  loadEnvLocalFallback();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const pubKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim() ?? '';
  const jwksUrl =
    process.env.SUPABASE_JWKS_URL?.trim() ||
    (url ? `${url.replace(/\/$/, '')}/auth/v1/.well-known/jwks.json` : '');

  console.log('=== Diagnóstico de Conexão Supabase (CasaSync) ===\n');

  console.log('1. Variáveis de ambiente (.env.local):');
  console.log(`   - NEXT_PUBLIC_SUPABASE_URL: ${isPlaceholder(url) ? 'PENDENTE' : `OK (${url})`}`);
  console.log(
    `   - NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: ${isPlaceholder(pubKey) ? 'PENDENTE' : `OK (${pubKey.slice(0, 18)}...)`}`
  );
  console.log(
    `   - SUPABASE_SECRET_KEY: ${isPlaceholder(secretKey) ? 'PENDENTE (placeholder)' : 'OK (preenchida)'}`
  );
  console.log(
    `   - SUPABASE_JWKS_URL: ${isPlaceholder(process.env.SUPABASE_JWKS_URL) ? 'PENDENTE (usando fallback derivado da URL)' : `OK (${jwksUrl})`}\n`
  );

  if (isPlaceholder(url) || isPlaceholder(pubKey)) {
    console.error('ERRO: Preencha NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY no .env.local.');
    process.exit(1);
  }

  let hasFailures = false;

  // 2. Teste HTTP / JWKS
  console.log('2. Conectividade HTTP & Auth JWKS:');
  try {
    const res = await fetch(`${url.replace(/\/$/, '')}/auth/v1/.well-known/jwks.json`, {
      headers: { apikey: pubKey },
    });
    if (res.ok) {
      const data = (await res.json()) as { keys?: unknown[] };
      console.log(`   - PASS: JWKS respondeu HTTP ${res.status} (${data.keys?.length ?? 0} chave(s)).`);
    } else {
      hasFailures = true;
      console.log(`   - FAIL: HTTP ${res.status} ${res.statusText}`);
    }
  } catch (err) {
    hasFailures = true;
    console.log(`   - FAIL: Erro de rede ao acessar Supabase (${err instanceof Error ? err.message : String(err)})`);
  }

  const supabase = createClient(url, pubKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 3. Teste Schema / Tabelas via PostgREST
  console.log('\n3. Verificação das tabelas (001_init.sql):');
  const { error: listsErr } = await supabase.from('shopping_lists').select('id').limit(1);
  if (listsErr) {
    hasFailures = true;
    console.log(`   - FAIL shopping_lists: [${listsErr.code ?? 'ERR'}] ${listsErr.message}`);
  } else {
    console.log('   - PASS: Tabela public.shopping_lists acessível via PostgREST.');
  }

  const { error: itemsErr } = await supabase.from('shopping_items').select('id').limit(1);
  if (itemsErr) {
    hasFailures = true;
    console.log(`   - FAIL shopping_items: [${itemsErr.code ?? 'ERR'}] ${itemsErr.message}`);
  } else {
    console.log('   - PASS: Tabela public.shopping_items acessível via PostgREST.');
  }

  // 4. Teste Auth Anônima
  console.log('\n4. Teste de Auth (Anonymous Sign-In):');
  const { data: anonData, error: anonErr } = await supabase.auth.signInAnonymously();
  if (anonErr) {
    hasFailures = true;
    console.log(`   - FAIL: ${anonErr.message}`);
  } else {
    console.log(`   - PASS: Sessão anônima criada (user_id: ${anonData.user?.id}).`);
  }

  // 5. Teste Realtime WebSocket
  console.log('\n5. Teste de Supabase Realtime (WebSocket):');
  const realtimeResult = await new Promise<string>((resolvePromise) => {
    const timeout = setTimeout(() => {
      resolvePromise('TIMEOUT (sem resposta em 6s)');
    }, 6000);

    const ch = supabase.channel('casasync-connection-check').subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        clearTimeout(timeout);
        void supabase.removeChannel(ch);
        resolvePromise('SUBSCRIBED');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(timeout);
        void supabase.removeChannel(ch);
        resolvePromise(`ERROR (${status})`);
      }
    });
  });

  if (realtimeResult === 'SUBSCRIBED') {
    console.log('   - PASS: Canal Realtime conectado (SUBSCRIBED).');
  } else {
    hasFailures = true;
    console.log(`   - FAIL: Realtime retornou ${realtimeResult}`);
  }

  // 6. Teste Admin (SUPABASE_SECRET_KEY)
  console.log('\n6. Teste Admin / Service Role (scripts/seed.ts):');
  if (isPlaceholder(secretKey)) {
    console.log('   - SKIP: SUPABASE_SECRET_KEY ainda está com valor de exemplo no .env.local.');
  } else {
    const admin = createClient(url, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: adminErr } = await admin.from('shopping_lists').select('id').limit(1);
    if (adminErr) {
      hasFailures = true;
      console.log(`   - FAIL: ${adminErr.message}`);
    } else {
      console.log('   - PASS: SUPABASE_SECRET_KEY validada com acesso administrativo.');
    }
  }

  await supabase.realtime.disconnect();
  console.log('\n=== Fim do Diagnóstico ===');
  process.exit(hasFailures ? 1 : 0);
}

main().catch((err) => {
  console.error('Erro inesperado:', err);
  process.exit(1);
});

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getSupabaseAdminClient } from '../src/lib/supabase/admin';
import { buildStarterChecklistInserts, DEFAULT_CATEGORY_NAMES } from '../src/utils/checklist';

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

async function main(): Promise<void> {
  loadEnvLocalFallback();

  const supabase = getSupabaseAdminClient();
  const shareCode = 'CASA-DEMO';
  const listName = 'Enxoval CasaSync (Demo)';

  console.log(`Conectando ao Supabase e garantindo a lista "${shareCode}"...`);

  const { data: existingList, error: fetchListError } = await supabase
    .from('shopping_lists')
    .select('*')
    .eq('share_code', shareCode)
    .maybeSingle();

  if (fetchListError) {
    throw new Error(`Erro ao consultar shopping_lists: ${fetchListError.message}`);
  }

  let listId = existingList?.id as string | undefined;

  if (!listId) {
    const { data: createdList, error: insertListError } = await supabase
      .from('shopping_lists')
      .insert({
        name: listName,
        share_code: shareCode,
      })
      .select('*')
      .single();

    if (insertListError || !createdList) {
      throw new Error(`Erro ao criar shopping_lists: ${insertListError?.message}`);
    }

    listId = createdList.id as string;
    console.log(`Lista criada com sucesso! ID: ${listId} | Código: ${shareCode}`);
  } else {
    console.log(`Lista existente encontrada. ID: ${listId} | Código: ${shareCode}`);
  }

  const { data: existingItems, error: fetchItemsError } = await supabase
    .from('shopping_items')
    .select('title')
    .eq('list_id', listId);

  if (fetchItemsError) {
    throw new Error(`Erro ao consultar shopping_items: ${fetchItemsError.message}`);
  }

  const inserts = buildStarterChecklistInserts(
    listId,
    (existingItems ?? []) as { title: string }[],
    'Eu',
    'Parceiro(a)'
  );

  if (inserts.length === 0) {
    console.log('Todos os itens iniciais das 6 categorias já existem no banco. Nada a inserir.');
    return;
  }

  const { error: insertItemsError } = await supabase.from('shopping_items').insert(inserts);

  if (insertItemsError) {
    throw new Error(`Erro ao inserir shopping_items: ${insertItemsError.message}`);
  }

  console.log(
    `Seed concluído! ${inserts.length} itens (Básicos e Luxos) inseridos nas 6 categorias: ${DEFAULT_CATEGORY_NAMES.join(', ')}.`
  );
  console.log(`Acesse no app usando o código de sala: ${shareCode} (ex: ?room=${shareCode})`);
}

main().catch((err) => {
  console.error('Falha ao executar seed:', err instanceof Error ? err.message : err);
  process.exit(1);
});

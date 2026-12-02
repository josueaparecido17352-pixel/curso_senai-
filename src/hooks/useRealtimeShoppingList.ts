import type { RealtimePostgresChangesPayload, SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '../lib/supabase/client';
import type {
  ItemStatus,
  ShoppingItemInsert,
  ShoppingItemRow,
  ShoppingItemUpdate,
  Tier,
} from '../lib/supabase/database.types';

export type RealtimeConnectionStatus = 'idle' | 'connecting' | 'subscribed' | 'error';

export interface NewShoppingItemInput {
  title: string;
  category: string;
  tier: Tier;
  status?: ItemStatus;
  assigned_to?: string | null;
  quantity?: number;
  estimated_price?: number | null;
  actual_price?: number | null;
  notes?: string | null;
  link?: string | null;
}

export interface UseRealtimeShoppingListOptions {
  actorName?: string;
  partnerName?: string;
  onRemoteChange?: (summary: string) => void;
  onError?: (message: string) => void;
  supabaseClient?: SupabaseClient;
}

const STATUS_CYCLE: ItemStatus[] = ['pendente', 'pesquisando', 'comprado'];

function toNumberOrNull(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(num) ? num : null;
}

export function normalizeShoppingItem(raw: ShoppingItemRow): ShoppingItemRow {
  const status: ItemStatus =
    raw.status === 'comprado' || raw.is_purchased
      ? 'comprado'
      : raw.status === 'pesquisando'
        ? 'pesquisando'
        : 'pendente';

  return {
    ...raw,
    status,
    is_purchased: status === 'comprado',
    quantity: Math.max(1, Number(raw.quantity) || 1),
    estimated_price: toNumberOrNull(raw.estimated_price),
    actual_price: toNumberOrNull(raw.actual_price),
  };
}

export function useRealtimeShoppingList(
  listId: string | null,
  options: UseRealtimeShoppingListOptions = {}
) {
  const {
    actorName = 'Eu',
    partnerName = 'Parceiro(a)',
    onRemoteChange,
    onError,
    supabaseClient,
  } = options;

  const [items, setItems] = useState<ShoppingItemRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeConnectionStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<number>(Date.now());

  const itemsRef = useRef<ShoppingItemRow[]>(items);
  itemsRef.current = items;

  const pendingMutationIdsRef = useRef<Set<string>>(new Set());
  const onRemoteChangeRef = useRef(onRemoteChange);
  onRemoteChangeRef.current = onRemoteChange;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const resolveClient = useCallback((): SupabaseClient | null => {
    if (supabaseClient) return supabaseClient;
    if (!isSupabaseConfigured()) return null;
    return getSupabaseBrowserClient();
  }, [supabaseClient]);

  // Carga inicial + inscrição Realtime na tabela shopping_items filtrada por list_id
  useEffect(() => {
    if (!listId) {
      setItems([]);
      setLoading(false);
      setRealtimeStatus('idle');
      return;
    }

    const supabase = resolveClient();
    if (!supabase) {
      setRealtimeStatus('idle');
      return;
    }

    let isCancelled = false;
    setLoading(true);
    setRealtimeStatus('connecting');

    const loadInitialItems = async () => {
      const { data, error } = await supabase
        .from('shopping_items')
        .select('*')
        .eq('list_id', listId)
        .order('created_at', { ascending: false });

      if (isCancelled) return;

      if (error) {
        onErrorRef.current?.(`Erro ao carregar itens: ${error.message}`);
        setLoading(false);
        setRealtimeStatus('error');
        return;
      }

      const normalized = ((data ?? []) as ShoppingItemRow[]).map(normalizeShoppingItem);
      setItems(normalized);
      setLoading(false);
      setLastSyncedAt(Date.now());
    };

    void loadInitialItems();

    const channel = supabase
      .channel(`shopping_items:${listId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'shopping_items',
          filter: `list_id=eq.${listId}`,
        },
        (payload: RealtimePostgresChangesPayload<ShoppingItemRow>) => {
          if (isCancelled) return;

          if (payload.eventType === 'INSERT') {
            const inserted = normalizeShoppingItem(payload.new as ShoppingItemRow);
            const wasLocalPending = pendingMutationIdsRef.current.delete(inserted.id);

            setItems((prev) => {
              if (prev.some((item) => item.id === inserted.id)) {
                return prev.map((item) => (item.id === inserted.id ? inserted : item));
              }
              return [inserted, ...prev];
            });
            setLastSyncedAt(Date.now());

            if (!wasLocalPending) {
              onRemoteChangeRef.current?.(`${inserted.added_by} adicionou "${inserted.title}"`);
            }
          } else if (payload.eventType === 'UPDATE') {
            const updated = normalizeShoppingItem(payload.new as ShoppingItemRow);
            const wasLocalPending = pendingMutationIdsRef.current.delete(updated.id);

            setItems((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            );
            setLastSyncedAt(Date.now());

            if (!wasLocalPending) {
              const statusText = updated.is_purchased ? 'como Comprado' : 'na lista';
              onRemoteChangeRef.current?.(`Atualizado em tempo real: "${updated.title}" (${statusText})`);
            }
          } else if (payload.eventType === 'DELETE') {
            const deletedId = (payload.old as Partial<ShoppingItemRow>)?.id;
            if (!deletedId) return;
            const wasLocalPending = pendingMutationIdsRef.current.delete(deletedId);

            setItems((prev) => prev.filter((item) => item.id !== deletedId));
            setLastSyncedAt(Date.now());

            if (!wasLocalPending) {
              onRemoteChangeRef.current?.('Um item foi removido da lista em outro dispositivo');
            }
          }
        }
      )
      .subscribe((status) => {
        if (isCancelled) return;
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('subscribed');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtimeStatus('error');
        }
      });

    return () => {
      isCancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [listId, resolveClient]);

  const addItem = useCallback(
    async (input: NewShoppingItemInput) => {
      if (!listId) return;
      const supabase = resolveClient();
      if (!supabase) return;

      const trimmedTitle = input.title.trim();
      if (!trimmedTitle) return;

      const tempId = `optimistic-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const status: ItemStatus = input.status ?? 'pendente';
      const optimisticRow: ShoppingItemRow = {
        id: tempId,
        list_id: listId,
        title: trimmedTitle,
        category: input.category,
        tier: input.tier,
        is_purchased: status === 'comprado',
        added_by: actorName,
        status,
        assigned_to: input.assigned_to !== undefined ? input.assigned_to : actorName,
        quantity: Math.max(1, input.quantity ?? 1),
        estimated_price: input.estimated_price ?? null,
        actual_price: input.actual_price ?? null,
        notes: input.notes?.trim() || null,
        link: input.link?.trim() || null,
        created_at: new Date().toISOString(),
      };

      // Optimistic UI update
      setItems((prev) => [optimisticRow, ...prev]);

      const payload: ShoppingItemInsert = {
        list_id: listId,
        title: optimisticRow.title,
        category: optimisticRow.category,
        tier: optimisticRow.tier,
        is_purchased: optimisticRow.is_purchased,
        added_by: optimisticRow.added_by,
        status: optimisticRow.status,
        assigned_to: optimisticRow.assigned_to,
        quantity: optimisticRow.quantity,
        estimated_price: optimisticRow.estimated_price,
        actual_price: optimisticRow.actual_price,
        notes: optimisticRow.notes,
        link: optimisticRow.link,
      };

      const { data, error } = await supabase
        .from('shopping_items')
        .insert(payload)
        .select('*')
        .single();

      if (error || !data) {
        // Rollback optimistic insert
        setItems((prev) => prev.filter((item) => item.id !== tempId));
        onErrorRef.current?.(`Não foi possível adicionar "${trimmedTitle}": ${error?.message ?? 'erro desconhecido'}`);
        return;
      }

      const persisted = normalizeShoppingItem(data as ShoppingItemRow);
      pendingMutationIdsRef.current.add(persisted.id);

      setItems((prev) => {
        // Caso o evento Realtime INSERT tenha chegado antes da resposta HTTP
        const alreadyHasPersisted = prev.some((i) => i.id === persisted.id);
        if (alreadyHasPersisted) {
          return prev.filter((i) => i.id !== tempId);
        }
        return prev.map((i) => (i.id === tempId ? persisted : i));
      });
      setLastSyncedAt(Date.now());
    },
    [listId, actorName, resolveClient]
  );

  const updateItem = useCallback(
    async (itemId: string, patch: ShoppingItemUpdate) => {
      if (!listId) return;
      const supabase = resolveClient();
      if (!supabase) return;

      const previousItem = itemsRef.current.find((i) => i.id === itemId);
      if (!previousItem) return;

      const nextStatus: ItemStatus =
        patch.status ??
        (patch.is_purchased !== undefined
          ? patch.is_purchased
            ? 'comprado'
            : previousItem.status === 'comprado'
              ? 'pendente'
              : previousItem.status
          : previousItem.status);

      const normalizedPatch: ShoppingItemUpdate = {
        ...patch,
        status: nextStatus,
        is_purchased: nextStatus === 'comprado',
      };

      pendingMutationIdsRef.current.add(itemId);

      // Optimistic update
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId ? normalizeShoppingItem({ ...item, ...normalizedPatch }) : item
        )
      );

      if (itemId.startsWith('optimistic-')) return;

      const { data, error } = await supabase
        .from('shopping_items')
        .update(normalizedPatch)
        .eq('id', itemId)
        .select('*')
        .single();

      if (error || !data) {
        pendingMutationIdsRef.current.delete(itemId);
        setItems((prev) => prev.map((item) => (item.id === itemId ? previousItem : item)));
        onErrorRef.current?.(`Erro ao atualizar item: ${error?.message ?? 'erro desconhecido'}`);
        return;
      }

      const persisted = normalizeShoppingItem(data as ShoppingItemRow);
      setItems((prev) => prev.map((item) => (item.id === itemId ? persisted : item)));
      setLastSyncedAt(Date.now());
    },
    [listId, resolveClient]
  );

  const cycleItemStatus = useCallback(
    async (itemId: string) => {
      const current = itemsRef.current.find((i) => i.id === itemId);
      if (!current) return;

      const idx = STATUS_CYCLE.indexOf(current.status);
      const nextStatus = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];

      await updateItem(itemId, {
        status: nextStatus,
        is_purchased: nextStatus === 'comprado',
        actual_price:
          nextStatus === 'comprado' && current.actual_price === null
            ? current.estimated_price
            : current.actual_price,
      });
    },
    [updateItem]
  );

  const cycleItemAssignee = useCallback(
    async (itemId: string) => {
      const current = itemsRef.current.find((i) => i.id === itemId);
      if (!current) return;

      const cycleOptions: (string | null)[] = [actorName, partnerName, 'Ambos', null];
      const currentIdx = cycleOptions.findIndex(
        (candidate) => candidate?.toLowerCase() === current.assigned_to?.toLowerCase()
      );
      const nextAssignee = cycleOptions[(currentIdx + 1) % cycleOptions.length];

      await updateItem(itemId, { assigned_to: nextAssignee });
    },
    [actorName, partnerName, updateItem]
  );

  const deleteItem = useCallback(
    async (itemId: string) => {
      if (!listId) return;
      const supabase = resolveClient();
      if (!supabase) return;

      const previousItems = itemsRef.current;
      pendingMutationIdsRef.current.add(itemId);

      // Optimistic delete
      setItems((prev) => prev.filter((item) => item.id !== itemId));

      if (itemId.startsWith('optimistic-')) return;

      const { error } = await supabase.from('shopping_items').delete().eq('id', itemId);

      if (error) {
        pendingMutationIdsRef.current.delete(itemId);
        setItems(previousItems);
        onErrorRef.current?.(`Erro ao remover item: ${error.message}`);
        return;
      }

      setLastSyncedAt(Date.now());
    },
    [listId, resolveClient]
  );

  const insertBatchItems = useCallback(
    async (inserts: ShoppingItemInsert[]): Promise<number> => {
      if (!listId || inserts.length === 0) return 0;
      const supabase = resolveClient();
      if (!supabase) return 0;

      const { data, error } = await supabase
        .from('shopping_items')
        .insert(inserts)
        .select('*');

      if (error) {
        onErrorRef.current?.(`Erro ao carregar checklist: ${error.message}`);
        return 0;
      }

      const persistedRows = ((data ?? []) as ShoppingItemRow[]).map(normalizeShoppingItem);
      for (const row of persistedRows) {
        pendingMutationIdsRef.current.add(row.id);
      }

      setItems((prev) => {
        const existingIds = new Set(prev.map((i) => i.id));
        const newOnes = persistedRows.filter((row) => !existingIds.has(row.id));
        return [...newOnes, ...prev];
      });
      setLastSyncedAt(Date.now());
      return persistedRows.length;
    },
    [listId, resolveClient]
  );

  const clearPurchasedItems = useCallback(async (): Promise<number> => {
    if (!listId) return 0;
    const supabase = resolveClient();
    if (!supabase) return 0;

    const previousItems = itemsRef.current;
    const purchasedIds = previousItems
      .filter((item) => item.is_purchased || item.status === 'comprado')
      .map((item) => item.id);

    if (purchasedIds.length === 0) return 0;

    for (const id of purchasedIds) {
      pendingMutationIdsRef.current.add(id);
    }

    setItems((prev) =>
      prev.filter((item) => !item.is_purchased && item.status !== 'comprado')
    );

    const { error } = await supabase
      .from('shopping_items')
      .delete()
      .eq('list_id', listId)
      .eq('is_purchased', true);

    if (error) {
      setItems(previousItems);
      onErrorRef.current?.(`Erro ao limpar comprados: ${error.message}`);
      return 0;
    }

    setLastSyncedAt(Date.now());
    return purchasedIds.length;
  }, [listId, resolveClient]);

  return {
    items,
    loading,
    realtimeStatus,
    lastSyncedAt,
    addItem,
    updateItem,
    cycleItemStatus,
    cycleItemAssignee,
    deleteItem,
    insertBatchItems,
    clearPurchasedItems,
  };
}
